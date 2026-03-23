import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { aiAssistantRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import {
    generateFlashcardsForLesson,
    saveFlashcards,
    getFlashcardsForLesson,
} from '../controllers/flashcard.controller.js';

const router = express.Router();

/**
 * @route   POST /api/ai/flashcards/generate
 * @desc    Generate AI flashcards from a lesson (instructor/admin only)
 * @access  Private (Instructor/Admin)
 * @rateLimit 10 requests per hour per user
 */
router.post('/generate', protect, authorize('instructor', 'admin'), aiAssistantRateLimiter, generateFlashcardsForLesson);

/**
 * @route   POST /api/ai/flashcards/save
 * @desc    Save generated flashcards to database
 * @access  Private (Instructor/Admin)
 */
router.post('/save', protect, authorize('instructor', 'admin'), saveFlashcards);

/**
 * @route   GET /api/ai/flashcards/lesson/:lessonId
 * @desc    Get all saved flashcards for a lesson
 * @access  Private (any authenticated user)
 */
router.get('/lesson/:lessonId', protect, getFlashcardsForLesson);

export default router;
