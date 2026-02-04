import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
    createQuiz,
    getQuiz,
    updateQuiz,
    deleteQuiz,
    submitQuiz,
} from '../controllers/quiz.controller.js';

const router = express.Router();

/**
 * @route   POST /api/quizzes
 * @desc    Create new quiz
 * @access  Private (Instructor/Admin)
 */
router.post('/', protect, authorize('instructor', 'admin'), createQuiz);

/**
 * @route   GET /api/quizzes/:id
 * @desc    Get single quiz
 * @access  Private
 */
router.get('/:id', protect, getQuiz);

/**
 * @route   PUT /api/quizzes/:id
 * @desc    Update quiz
 * @access  Private (Instructor/Admin)
 */
router.put('/:id', protect, authorize('instructor', 'admin'), updateQuiz);

/**
 * @route   DELETE /api/quizzes/:id
 * @desc    Delete quiz
 * @access  Private (Instructor/Admin)
 */
router.delete('/:id', protect, authorize('instructor', 'admin'), deleteQuiz);

/**
 * @route   POST /api/quizzes/:id/submit
 * @desc    Submit quiz
 * @access  Private (Student)
 */
router.post('/:id/submit', protect, submitQuiz);

export default router;
