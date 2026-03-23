import multer from 'multer';
import fs from 'fs';
import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import storageService from '../services/storage.service.js';

/**
 * Fields an instructor may change on a lesson. `course` is intentionally
 * excluded: moving a lesson to another course would let an instructor attach
 * content to a course they do not own.
 */
const LESSON_UPDATABLE_FIELDS = [
    'title',
    'description',
    'order',
    'isFree',
    'isPublished',
    'content',
    'resources',
    'thumbnail',
];

const pickUpdatable = (body = {}) => {
    const update = {};
    for (const field of LESSON_UPDATABLE_FIELDS) {
        if (body[field] !== undefined) update[field] = body[field];
    }
    return update;
};

/**
 * Get single lesson by ID
 * GET /api/lessons/:lessonId
 */
export const getLessonById = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.lessonId).populate('course', 'title instructor');
        if (!lesson) {
            return res.status(404).json({ success: false, message: 'Lesson not found' });
        }

        // Apply the same rules as video playback so lesson notes/resources are not
        // exposed to users who are neither enrolled nor the course instructor.
        if (req.user.role !== 'admin') {
            const courseId = lesson.course?._id?.toString();
            const isInstructor = lesson.course?.instructor?.toString() === req.user._id.toString();
            const isEnrolled = (req.user.enrolledCourses || []).some(
                (c) => c.toString() === courseId
            );

            if (!isInstructor && !isEnrolled && !lesson.isFree) {
                return res.status(403).json({
                    success: false,
                    message: 'You must be enrolled in this course to view this lesson',
                });
            }
        }

        res.status(200).json({ success: true, data: lesson });
    } catch (error) {
        console.error('Get lesson error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to fetch lesson' });
    }
};

// Configure multer for temporary local storage
const upload = multer({ dest: 'uploads/' });

/**
 * Create a new lesson in a course the caller owns.
 * POST /api/lessons
 *
 * Ownership is enforced by `requireCourseOwner` in the route, which attaches
 * `req.course`.
 */
export const createLesson = async (req, res) => {
    try {
        const { title, description, order, isFree } = req.body;
        const course = req.course;

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        if (!title || !String(title).trim()) {
            return res.status(400).json({
                success: false,
                message: 'Lesson title is required',
            });
        }

        const lesson = await Lesson.create({
            title: String(title).trim(),
            description,
            course: course._id,
            order: order || course.lessons.length + 1,
            isFree: Boolean(isFree),
            videoUrl: 'pending_upload',
            duration: 0,
        });

        course.lessons.push(lesson._id);
        await course.save();

        res.status(201).json({
            success: true,
            data: lesson,
        });
    } catch (error) {
        console.error('Create lesson error:', error.message);
        res.status(400).json({
            success: false,
            message: 'Failed to create lesson',
        });
    }
};

/**
 * Update lesson (ownership enforced by `requireLessonOwner`).
 * PUT /api/lessons/:id
 */
export const updateLesson = async (req, res) => {
    try {
        const lesson = req.lesson;

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        Object.assign(lesson, pickUpdatable(req.body));
        await lesson.save();

        res.status(200).json({
            success: true,
            data: lesson,
        });
    } catch (error) {
        console.error('Update lesson error:', error.message);
        res.status(400).json({
            success: false,
            message: 'Failed to update lesson',
        });
    }
};

/**
 * Delete lesson (ownership enforced by `requireLessonOwner`).
 * DELETE /api/lessons/:id
 */
export const deleteLesson = async (req, res) => {
    try {
        const lesson = req.lesson;

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        const course = req.course;

        if (course) {
            course.lessons = course.lessons.filter(
                (lessonId) => lessonId.toString() !== lesson._id.toString()
            );
            await course.save();
        }

        if (lesson.videoPublicId) {
            try {
                await storageService.deleteFile(lesson.videoPublicId, 'video');
            } catch (err) {
                console.error('Failed to delete video from Cloudinary:', err.message);
            }
        }

        await lesson.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Lesson deleted successfully',
        });
    } catch (error) {
        console.error('Delete lesson error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to delete lesson',
        });
    }
};

/**
 * Upload video for a lesson (ownership enforced by `requireLessonOwner`).
 * POST /api/lessons/:lessonId/video
 */
export const uploadVideo = async (req, res) => {
    try {
        const file = req.file;
        const lesson = req.lesson;
        const course = req.course;

        if (!file) {
            return res.status(400).json({
                success: false,
                message: 'No video file provided',
            });
        }

        if (!lesson || !course) {
            fs.unlinkSync(file.path);
            return res.status(404).json({
                success: false,
                message: 'Lesson not found',
            });
        }

        const result = await storageService.uploadVideo(file.path, {
            folder: `skillify/courses/${course._id}/lessons`,
            public_id: `lesson-${lesson._id}`,
        });

        fs.unlinkSync(file.path);

        lesson.videoUrl = result.url;
        lesson.videoPublicId = result.publicId;
        lesson.duration = result.duration;
        await lesson.save();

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
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        console.error('Video upload error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to upload video',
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

        if (!lesson.videoPublicId) {
            return res.status(404).json({
                success: false,
                message: 'No video content for this lesson',
            });
        }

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
            // Primary check: Enrollment document created by the enroll endpoint
            const enrollment = await Enrollment.findOne({
                student: userId,
                course: lesson.course,
                status: 'active',
            });

            if (enrollment) {
                hasAccess = true;
                enrollment.lastAccessedAt = Date.now();
                await enrollment.save();
            } else {
                // Fallback: legacy enrollments recorded only on the user document
                const user = await User.findById(userId).select('enrolledCourses');
                const enrolledInUser = user?.enrolledCourses?.some(
                    (cId) => cId.toString() === course._id.toString()
                );

                if (enrolledInUser) {
                    hasAccess = true;
                    await Enrollment.findOneAndUpdate(
                        { student: userId, course: lesson.course },
                        { student: userId, course: lesson.course, status: 'active', enrolledAt: new Date() },
                        { upsert: true, new: true }
                    );
                }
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
        console.error('Get secure URL error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to generate secure URL',
        });
    }
};

// Export multer middleware for use in routes
export const uploadMiddleware = upload.single('video');
