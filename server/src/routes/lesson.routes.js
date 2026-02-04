import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
    uploadVideo,
    getSecureVideoUrl,
    uploadMiddleware,
    createLesson,
    updateLesson,
    deleteLesson
} from '../controllers/lesson.controller.js';

const router = express.Router();

// All routes are protected
router.use(protect);

/**
 * @route   POST /api/lessons
 * @desc    Create new lesson (metadata)
 * @access  Instructor/Admin
 */
router.post(
    '/',
    authorize('instructor', 'admin'),
    createLesson
);

/**
 * @route   PUT /api/lessons/:id
 * @desc    Update lesson
 * @access  Instructor/Admin
 */
router.put(
    '/:id',
    authorize('instructor', 'admin'),
    updateLesson
);

/**
 * @route   DELETE /api/lessons/:id
 * @desc    Delete lesson
 * @access  Instructor/Admin
 */
router.delete(
    '/:id',
    authorize('instructor', 'admin'),
    deleteLesson
);

/**
 * @route   POST /api/lessons/:lessonId/video
 * @desc    Upload video for a lesson
 * @access  Instructor/Admin
 */
router.post(
    '/:lessonId/video',
    authorize('instructor', 'admin'),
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
