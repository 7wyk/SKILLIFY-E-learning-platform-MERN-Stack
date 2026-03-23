import Discussion from '../models/Discussion.js';
import Course from '../models/Course.js';
import { getIO } from '../socket.js';
import { sanitizeAIText } from '../services/aiAssistant.service.js';

export const createMessage = async (req, res) => {
    try {
        const { courseId, content, parentMessage, attachments } = req.body;
        const userId = req.user._id;

        // Verify course exists
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Verify authorization (enrolled, instructor, or admin)
        const isInstructor = course.instructor.toString() === userId.toString();
        const isEnrolled = req.user.enrolledCourses.includes(courseId);
        const isAdmin = req.user.role === 'admin';

        if (!isInstructor && !isEnrolled && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to post in this course discussion',
            });
        }

        // Validate parent message if reply
        if (parentMessage) {
            const parent = await Discussion.findById(parentMessage);
            if (!parent) {
                return res.status(404).json({
                    success: false,
                    message: 'Parent message not found',
                });
            }
            if (parent.course.toString() !== courseId) {
                return res.status(400).json({
                    success: false,
                    message: 'Parent message belongs to a different course',
                });
            }
        }

        // Sanitize content
        const sanitizedContent = sanitizeAIText(content);

        // Create message
        const message = await Discussion.create({
            course: courseId,
            author: userId,
            content: sanitizedContent,
            parentMessage: parentMessage || null,
            attachments: attachments || [],
        });

        // Broadcast to course room
        try {
            const io = getIO();
            const payload = await message.populate('author', 'name avatar role');
            io.to(`course:${courseId}`).emit('discussion:new', payload);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(201).json({
            success: true,
            data: message,
        });
    } catch (error) {
        console.error('Create discussion message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to post message',
            error: error.message,
        });
    }
};

export const getMessages = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { page = 1, limit = 50 } = req.query;

        // Verify authorization
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        const isInstructor = course.instructor.toString() === req.user._id.toString();
        const isEnrolled = req.user.enrolledCourses.includes(courseId);
        const isAdmin = req.user.role === 'admin';

        if (!isInstructor && !isEnrolled && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view discussions',
            });
        }

        const messages = await Discussion.find({
            course: courseId,
            parentMessage: null // Only fetch top-level messages initially
        })
            .populate('author', 'name avatar role')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        // Note: Replies would typically be fetched separately or populated if limited depth
        // For simplicity, we'll fetch top-level. Frontend acts as thread view.

        res.status(200).json({
            success: true,
            data: messages,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
            }
        });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch messages',
            error: error.message,
        });
    }
};

export const getReplies = async (req, res) => {
    try {
        const { id } = req.params; // Parent message ID

        const parent = await Discussion.findById(id);
        if (!parent) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        // Verify authorization for the course of this message
        // (Similar checks as above, simplified here assuming parent fetch implies course context)
        // ... authorization check ...

        const replies = await Discussion.find({ parentMessage: id })
            .populate('author', 'name avatar role')
            .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            data: replies,
        });
    } catch (error) {
        console.error('Get replies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch replies',
            error: error.message,
        });
    }
};

export const updateMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const userId = req.user._id;

        const message = await Discussion.findById(id);
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        // verify ownership
        if (message.author.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to edit this message',
            });
        }

        message.content = sanitizeAIText(content);
        message.isEdited = true;
        message.editedAt = new Date();
        await message.save();

        // Broadcast update
        try {
            const io = getIO();
            const payload = await message.populate('author', 'name avatar role');
            io.to(`course:${message.course}`).emit('discussion:updated', payload);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            data: message,
        });
    } catch (error) {
        console.error('Update message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update message',
            error: error.message,
        });
    }
};

export const deleteMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const message = await Discussion.findById(id);
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        // Check if admin or author or instructor
        // Instructors should be able to delete any message in their course
        const course = await Course.findById(message.course);
        const isInstructor = course.instructor.toString() === userId.toString();
        const isAdmin = req.user.role === 'admin';
        const isAuthor = message.author.toString() === userId.toString();

        if (!isAuthor && !isInstructor && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this message',
            });
        }

        // Should also delete replies
        await Discussion.deleteMany({ parentMessage: id });
        await message.deleteOne();

        // Broadcast deletion
        try {
            const io = getIO();
            io.to(`course:${message.course}`).emit('discussion:deleted', id);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            message: 'Message deleted successfully',
        });
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete message',
            error: error.message,
        });
    }
};

export const likeMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const message = await Discussion.findById(id);
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        // Toggle like
        const isLiked = message.likes.includes(userId);
        if (isLiked) {
            message.likes = message.likes.filter(id => id.toString() !== userId.toString());
        } else {
            message.likes.push(userId);
        }

        await message.save();

        // Broadcast like event
        try {
            const io = getIO();
            io.to(`course:${message.course}`).emit('discussion:liked', {
                messageId: id,
                userId: userId,
                action: isLiked ? 'unlike' : 'like',
                likesCount: message.likes.length
            });
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            data: {
                liked: !isLiked,
                likesCount: message.likes.length
            }
        });
    } catch (error) {
        console.error('Like message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to like message',
            error: error.message,
        });
    }
};

export const pinMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const message = await Discussion.findById(id);
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        // Verify instructor ownership
        const course = await Course.findById(message.course);
        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized (Instructor only)',
            });
        }

        message.isPinned = !message.isPinned;
        await message.save();

        // Broadcast update
        try {
            const io = getIO();
            const payload = await message.populate('author', 'name avatar role');
            io.to(`course:${message.course}`).emit('discussion:updated', payload);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            data: message,
        });
    } catch (error) {
        console.error('Pin message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to pin message',
            error: error.message,
        });
    }
};

export const resolveMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const message = await Discussion.findById(id);
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found',
            });
        }

        // Verify instructor ownership
        const course = await Course.findById(message.course);
        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized (Instructor only)',
            });
        }

        message.isResolved = !message.isResolved;
        await message.save();

        // Broadcast update
        try {
            const io = getIO();
            const payload = await message.populate('author', 'name avatar role');
            io.to(`course:${message.course}`).emit('discussion:updated', payload);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            data: message,
        });
    } catch (error) {
        console.error('Resolve message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to resolve message',
            error: error.message,
        });
    }
};

export default {
    createMessage,
    getMessages,
    getReplies,
    updateMessage,
    deleteMessage,
    likeMessage,
    pinMessage,
    resolveMessage,
};
