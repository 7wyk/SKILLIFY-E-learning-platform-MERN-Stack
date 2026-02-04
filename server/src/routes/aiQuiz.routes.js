import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import {
    generateQuizFromLesson,
    getAIQuizzesForLesson,
    regenerateQuiz,
    deleteAIQuiz,
    getAIQuizStats
} from '../controllers/aiQuiz.controller.js';

const router = express.Router();

/**
 * @route   POST /api/ai/quiz/generate
 * @desc    Generate quiz questions from lesson using AI
 * @access  Private (Instructor/Admin)
 * @rateLimit 10 requests per hour per user
 */
router.post(
    '/generate',
    protect,
    authorize('instructor', 'admin'),
    aiRateLimiter,
    generateQuizFromLesson
);

/**
 * @route   GET /api/ai/quiz/lesson/:lessonId
 * @desc    Get all AI-generated quizzes for a specific lesson
 * @access  Private (Instructor/Admin - course owner)
 */
router.get(
    '/lesson/:lessonId',
    protect,
    authorize('instructor', 'admin'),
    getAIQuizzesForLesson
);

/**
 * @route   POST /api/ai/quiz/:quizId/regenerate
 * @desc    Regenerate questions for an existing AI quiz
 * @access  Private (Instructor/Admin - course owner)
 * @rateLimit 10 requests per hour per user
 */
router.post(
    '/:quizId/regenerate',
    protect,
    authorize('instructor', 'admin'),
    aiRateLimiter,
    regenerateQuiz
);

/**
 * @route   DELETE /api/ai/quiz/:quizId
 * @desc    Delete an AI-generated quiz
 * @access  Private (Instructor/Admin - course owner)
 */
router.delete(
    '/:quizId',
    protect,
    authorize('instructor', 'admin'),
    deleteAIQuiz
);

/**
 * @route   GET /api/ai/quiz/stats
 * @desc    Get AI quiz generation statistics for logged-in instructor
 * @access  Private (Instructor/Admin)
 */
router.get(
    '/stats',
    protect,
    authorize('instructor', 'admin'),
    getAIQuizStats
);

export default router;
