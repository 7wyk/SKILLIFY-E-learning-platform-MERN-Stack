import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
    createCheckoutSession,
    getPaymentHistory,
    getPaymentById,
} from '../controllers/payment.controller.js';

const router = express.Router();

/**
 * @route   POST /api/payments/checkout/course/:courseId
 * @desc    Create Stripe checkout session for course purchase
 * @access  Private (Student)
 */
router.post('/checkout/course/:courseId', protect, createCheckoutSession);

/**
 * @route   GET /api/payments/history
 * @desc    Get user's payment history
 * @access  Private
 */
router.get('/history', protect, getPaymentHistory);

/**
 * @route   GET /api/payments/:id
 * @desc    Get single payment details
 * @access  Private
 */
router.get('/:id', protect, getPaymentById);

export default router;
