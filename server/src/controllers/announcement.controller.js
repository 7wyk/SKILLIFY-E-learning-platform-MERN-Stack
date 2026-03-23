import Announcement from '../models/Announcement.js';
import Course from '../models/Course.js';
import { getIO } from '../socket.js';

export const createAnnouncement = async (req, res) => {
    try {
        const { courseId, title, content, priority = 'normal' } = req.body;
        const userId = req.user._id;

        // Verify course exists
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Verify instructor ownership
        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to post announcements for this course',
            });
        }

        // Create announcement
        const announcement = await Announcement.create({
            course: courseId,
            instructor: userId,
            title,
            content,
            priority,
        });

        // Broadcast to course room
        try {
            const io = getIO();
            const payload = await announcement.populate('instructor', 'name avatar');
            io.to(`course:${courseId}`).emit('announcement:new', payload);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(201).json({
            success: true,
            data: announcement,
        });
    } catch (error) {
        console.error('Create announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create announcement',
            error: error.message,
        });
    }
};

export const getAnnouncements = async (req, res) => {
    try {
        const { courseId } = req.params;

        // Verify enrollment or instructor
        // This should ideally be a common function or middleware since it's used often
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        const isInstructor = course.instructor.toString() === req.user._id.toString();
        // enrolledCourses holds ObjectIds, so a raw string includes() always fails.
        const isEnrolled = (req.user.enrolledCourses || []).some(
            (id) => id.toString() === courseId.toString()
        );
        const isAdmin = req.user.role === 'admin';

        if (!isInstructor && !isEnrolled && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view announcements for this course',
            });
        }

        const announcements = await Announcement.find({ course: courseId })
            .populate('instructor', 'name avatar')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: announcements.length,
            data: announcements,
        });
    } catch (error) {
        console.error('Get announcements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch announcements',
            error: error.message,
        });
    }
};

export const updateAnnouncement = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content, priority } = req.body;
        const userId = req.user._id;

        let announcement = await Announcement.findById(id);
        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found',
            });
        }

        // Verify ownership
        if (req.user.role !== 'admin' && announcement.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this announcement',
            });
        }

        // Update fields
        if (title) announcement.title = title;
        if (content) announcement.content = content;
        if (priority) announcement.priority = priority;

        await announcement.save();

        // Broadcast update
        try {
            const io = getIO();
            const payload = await announcement.populate('instructor', 'name avatar');
            io.to(`course:${announcement.course}`).emit('announcement:updated', payload);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            data: announcement,
        });
    } catch (error) {
        console.error('Update announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update announcement',
            error: error.message,
        });
    }
};

export const deleteAnnouncement = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const announcement = await Announcement.findById(id);
        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found',
            });
        }

        // Verify ownership
        if (req.user.role !== 'admin' && announcement.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this announcement',
            });
        }

        const courseId = announcement.course;
        await announcement.deleteOne();

        // Broadcast deletion
        try {
            const io = getIO();
            io.to(`course:${courseId}`).emit('announcement:deleted', id);
        } catch (error) {
            console.error('Socket broadcast failed:', error);
        }

        res.status(200).json({
            success: true,
            message: 'Announcement deleted successfully',
        });
    } catch (error) {
        console.error('Delete announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete announcement',
            error: error.message,
        });
    }
};

export const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const announcement = await Announcement.findById(id);
        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found',
            });
        }

        // Add user to readBy if not already present
        if (!announcement.readBy.includes(userId)) {
            announcement.readBy.push(userId);
            await announcement.save();
        }

        res.status(200).json({
            success: true,
            message: 'Marked as read',
        });
    } catch (error) {
        console.error('Mark read error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to mark as read',
            error: error.message,
        });
    }
};

export default {
    createAnnouncement,
    getAnnouncements,
    updateAnnouncement,
    deleteAnnouncement,
    markAsRead,
};
