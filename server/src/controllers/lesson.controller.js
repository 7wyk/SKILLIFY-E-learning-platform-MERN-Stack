import multer from 'multer';
import fs from 'fs';
import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import storageService from '../services/storage.service.js';

// Configure multer for temporary local storage
const upload = multer({ dest: 'uploads/' });

/**
 * Create a new lesson
 * POST /api/lessons
 */
export const createLesson = async (req, res) => {
    try {
        const { courseId, title, description, order, isFree } = req.body;

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Verify ownership
        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to add lessons to this course',
            });
        }

        // Create lesson
        const lesson = await Lesson.create({
            title,
            description,
            course: courseId,
            order: order || (course.lessons.length + 1),
            isFree: isFree || false,
            videoUrl: 'pending_upload',
            duration: 0,
        });

        // Add lesson to course
        course.lessons.push(lesson._id);
        await course.save();

        res.status(201).json({
            success: true,
            data: lesson,
        });
    } catch (error) {
        console.error('Create lesson error:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to create lesson',
            error: error.message,
        });
    }
};

/**
 * Update lesson
 * PUT /api/lessons/:id
 */
export const updateLesson = async (req, res) => {
    try {
        let lesson = await Lesson.findById(req.params.id);

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Verify ownership
        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this lesson',
            });
        }

        lesson = await Lesson.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });

        res.status(200).json({
            success: true,
            data: lesson,
        });
    } catch (error) {
        console.error('Update lesson error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update lesson',
            error: error.message,
        });
    }
};

/**
 * Delete lesson
 * DELETE /api/lessons/:id
 */
export const deleteLesson = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.id);

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        const course = await Course.findById(lesson.course);
        if (course) {
            // Verify ownership
            if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to delete this lesson',
                });
            }

            // Remove lesson from course
            course.lessons = course.lessons.filter(
                (lessonId) => lessonId.toString() !== req.params.id
            );
            await course.save();
        }

        // Optional: Delete video from Cloudinary
        if (lesson.videoPublicId) {
            try {
                await storageService.deleteFile(lesson.videoPublicId, 'video');
            } catch (err) {
                console.error('Failed to delete video from Cloudinary', err);
            }
        }

        await lesson.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Lesson deleted successfully',
        });
    } catch (error) {
        console.error('Delete lesson error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete lesson',
            error: error.message,
        });
    }
};

/**
 * Upload video for a lesson
 * POST /api/lessons/:lessonId/video
 */
export const uploadVideo = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const file = req.file;

        if (!file) {
            return res.status(400).json({
                success: false,
                message: 'No video file provided',
            });
        }

        // Find lesson
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            // Clean up file if lesson not found
            fs.unlinkSync(file.path);
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        // Verify ownership (Instructor only)
        // Note: Middleware already checks "instructor" role, but we need to ensure
        // the instructor owns the course this lesson belongs to.
        const course = await Course.findById(lesson.course);
        if (!course) {
            fs.unlinkSync(file.path);
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            fs.unlinkSync(file.path);
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this lesson',
            });
        }

        // Upload to Cloudinary
        const result = await storageService.uploadVideo(file.path, {
            folder: `skillify/courses/${course._id}/lessons`,
            public_id: `lesson-${lesson._id}`,
        });

        // Clean up local file
        fs.unlinkSync(file.path);

        // Update lesson with video details
        lesson.videoUrl = result.url;
        lesson.videoPublicId = result.publicId;
        lesson.duration = result.duration; // Duration in seconds from Cloudinary
        await lesson.save();

        // Update total course duration
        await course.calculateTotalDuration();
        await course.save();

        res.json({
            success: true,
            message: 'Video uploaded successfully',
            data: {
                videoUrl: lesson.videoUrl,
                duration: lesson.duration,
            },
        });
    } catch (error) {
        // Clean up local file in case of error
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        console.error('Video upload error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload video',
            error: error.message,
        });
    }
};

/**
 * Get secure video URL for playback
 * GET /api/lessons/:lessonId/access
 */
export const getSecureVideoUrl = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const userId = req.user._id;

        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        // Check if lesson has a video
        if (!lesson.videoPublicId) {
            return res.status(404).json({
                success: false,
                message: 'No video content for this lesson',
            });
        }

        // Check access permissions
        // 1. Instructor of the course
        // 2. Admin
        // 3. Enrolled student

        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        let hasAccess = false;

        if (req.user.role === 'admin') {
            hasAccess = true;
        } else if (course.instructor.toString() === userId.toString()) {
            hasAccess = true;
        } else {
            // Check enrollment for students
            const enrollment = await Enrollment.findOne({
                student: userId,
                course: lesson.course,
                status: 'active',
            });

            if (enrollment) {
                hasAccess = true;

                // Update last accessed time
                enrollment.lastAccessedAt = Date.now();
                await enrollment.save();
            }
        }

        if (!hasAccess && !lesson.isFree) {
            return res.status(403).json({
                success: false,
                message: 'You must be enrolled in this course to view the video',
            });
        }

        // Generate signed URL (valid for 1 hour)
        const signedUrl = storageService.generateSignedUrl(lesson.videoPublicId, 3600);

        res.json({
            success: true,
            data: {
                videoUrl: signedUrl,
                expiresIn: 3600,
            },
        });
    } catch (error) {
        console.error('Get secure URL error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate secure URL',
            error: error.message,
        });
    }
};

// Export multer middleware for use in routes
export const uploadMiddleware = upload.single('video');
