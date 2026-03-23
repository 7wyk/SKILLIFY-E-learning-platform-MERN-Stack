import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { requireQuizOwner, requireCourseOwner } from '../middleware/ownership.middleware.js';
import {
    createQuiz,
    getQuiz,
    updateQuiz,
    deleteQuiz,
    submitQuiz,
    generateAIQuizQuestions,
} from '../controllers/quiz.controller.js';

const router = express.Router();

/**
 * @route   POST /api/quizzes/generate-ai
 * @desc    Generate quiz questions using AI from a topic
 * @access  Private (Instructor/Admin)
 */
router.post('/generate-ai', protect, authorize('instructor', 'admin'), generateAIQuizQuestions);

/**
 * @route   POST /api/quizzes
 * @desc    Create new quiz in a course the caller owns
 * @access  Private (Instructor/Admin)
 */
router.post(
    '/',
    protect,
    authorize('instructor', 'admin'),
    requireCourseOwner('courseId', { bodyField: 'courseId' }),
    createQuiz
);

/**
 * @route   GET /api/quizzes/:id
 * @desc    Get single quiz
 * @access  Private
 */
router.get('/:id', protect, getQuiz);

/**
 * @route   PUT /api/quizzes/:id
 * @desc    Update quiz (owner of the parent course, or admin)
 * @access  Private (Instructor/Admin)
 */
router.put('/:id', protect, authorize('instructor', 'admin'), requireQuizOwner('id'), updateQuiz);

/**
 * @route   DELETE /api/quizzes/:id
 * @desc    Delete quiz (owner of the parent course, or admin)
 * @access  Private (Instructor/Admin)
 */
router.delete('/:id', protect, authorize('instructor', 'admin'), requireQuizOwner('id'), deleteQuiz);

/**
 * @route   POST /api/quizzes/:id/submit
 * @desc    Submit quiz
 * @access  Private (Student)
 */
router.post('/:id/submit', protect, submitQuiz);

export default router;
