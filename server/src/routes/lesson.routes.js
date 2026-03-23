import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { requireLessonOwner, requireCourseOwner } from '../middleware/ownership.middleware.js';
import {
    uploadVideo,
    getSecureVideoUrl,
    uploadMiddleware,
    createLesson,
    updateLesson,
    deleteLesson,
    getLessonById,
} from '../controllers/lesson.controller.js';

const router = express.Router();

// All routes are protected
router.use(protect);

/**
 * @route   GET /api/lessons/:lessonId
 * @desc    Get single lesson details (title, description, content)
 * @access  Private (any authenticated user)
 */
router.get('/:lessonId', getLessonById);

/**
 * @route   POST /api/lessons
 * @desc    Create new lesson in a course the caller owns
 * @access  Instructor/Admin
 */
router.post(
    '/',
    authorize('instructor', 'admin'),
    requireCourseOwner('courseId', { bodyField: 'courseId' }),
    createLesson
);

/**
 * @route   PUT /api/lessons/:id
 * @desc    Update lesson (owner of the parent course, or admin)
 * @access  Instructor/Admin
 */
router.put(
    '/:id',
    authorize('instructor', 'admin'),
    requireLessonOwner('id'),
    updateLesson
);

/**
 * @route   DELETE /api/lessons/:id
 * @desc    Delete lesson (owner of the parent course, or admin)
 * @access  Instructor/Admin
 */
router.delete(
    '/:id',
    authorize('instructor', 'admin'),
    requireLessonOwner('id'),
    deleteLesson
);

/**
 * @route   POST /api/lessons/:lessonId/video
 * @desc    Upload video for a lesson the caller owns
 * @access  Instructor/Admin
 */
router.post(
    '/:lessonId/video',
    authorize('instructor', 'admin'),
    requireLessonOwner('lessonId'),
    uploadMiddleware,
    uploadVideo
);

/**
 * @route   GET /api/lessons/:lessonId/access
 * @desc    Get secure video URL for playback
 * @access  Enrolled Students/Instructor/Admin
 */
router.get('/:lessonId/access', getSecureVideoUrl);

export default router;
