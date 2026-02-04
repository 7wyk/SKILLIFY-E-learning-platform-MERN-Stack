import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
    getPlans,
    createSubscriptionCheckout,
    getSubscription,
    cancelSubscription,
} from '../controllers/subscription.controller.js';

const router = express.Router();

/**
 * @route   GET /api/subscriptions/plans
 * @desc    Get available subscription plans
 * @access  Public
 */
router.get('/plans', getPlans);

/**
 * @route   POST /api/subscriptions/checkout
 * @desc    Create subscription checkout session
 * @access  Private
 */
router.post('/checkout', protect, createSubscriptionCheckout);

/**
 * @route   GET /api/subscriptions/me
 * @desc    Get user's active subscription
 * @access  Private
 */
router.get('/me', protect, getSubscription);

/**
 * @route   POST /api/subscriptions/cancel
 * @desc    Cancel user's subscription
 * @access  Private
 */
router.post('/cancel', protect, cancelSubscription);

export default router;
