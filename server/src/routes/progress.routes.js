import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
    getProgress,
    updateLessonProgress,
} from '../controllers/progress.controller.js';

const router = express.Router();

/**
 * @route   GET /api/progress/:courseId
 * @desc    Get progress for a course
 * @access  Private (Student)
 */
router.get('/:courseId', protect, getProgress);

/**
 * @route   POST /api/progress/:courseId/lessons/:lessonId/complete
 * @desc    Mark lesson as complete
 * @access  Private (Student)
 */
router.post('/:courseId/lessons/:lessonId/complete', protect, updateLessonProgress);

export default router;
