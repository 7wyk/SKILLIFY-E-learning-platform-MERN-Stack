import Payment from '../models/Payment.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { createCoursePayment } from '../services/payment.service.js';
import { enrollUserInCourse } from '../utils/transaction.util.js';

/**
 * Create Stripe checkout session for course purchase
 * POST /api/payments/checkout/course/:courseId
 */
export const createCheckoutSession = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user._id;

        // Get course details
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Check if course is free
        if (course.isFree) {
            return res.status(400).json({
                success: false,
                message: 'This course is free. Use enrollment endpoint instead.',
            });
        }

        // Check if user already enrolled
        const user = await User.findById(userId);
        if (user.enrolledCourses.includes(courseId)) {
            return res.status(400).json({
                success: false,
                message: 'You are already enrolled in this course',
            });
        }

        // Calculate final price (with discount if applicable)
        let finalPrice = course.price;
        if (course.discount?.percentage > 0 && course.discount?.validUntil > new Date()) {
            finalPrice = course.price * (1 - course.discount.percentage / 100);
        }

        // Create payment record
        const payment = await Payment.create({
            user: userId,
            type: 'course',
            course: courseId,
            amount: finalPrice,
            currency: 'usd',
            status: 'pending',
            gateway: 'stripe',
        });

        // Create Stripe payment intent
        const paymentIntent = await createCoursePayment({
            amount: finalPrice,
            currency: 'usd',
            courseId: courseId.toString(),
            userId: userId.toString(),
            userEmail: req.user.email,
        });

        // Update payment with Stripe details
        payment.stripePaymentIntentId = paymentIntent.id;
        await payment.save();

        res.status(200).json({
            success: true,
            data: {
                paymentId: payment._id,
                clientSecret: paymentIntent.client_secret,
                amount: finalPrice,
                currency: 'usd',
            },
        });
    } catch (error) {
        console.error('Create checkout session error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create checkout session',
            error: error.message,
        });
    }
};

/**
 * Get user's payment history
 * GET /api/payments/history
 */
export const getPaymentHistory = async (req, res) => {
    try {
        const userId = req.user._id;

        const payments = await Payment.find({ user: userId })
            .populate('course', 'title thumbnail price')
            .populate('subscription', 'plan price')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: payments.length,
            data: payments,
        });
    } catch (error) {
        console.error('Get payment history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment history',
            error: error.message,
        });
    }
};

/**
 * Get single payment details
 * GET /api/payments/:id
 */
export const getPaymentById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        const payment = await Payment.findOne({
            _id: id,
            user: userId,
        })
            .populate('course', 'title thumbnail price instructor')
            .populate('subscription', 'plan price status');

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found',
            });
        }

        res.status(200).json({
            success: true,
            data: payment,
        });
    } catch (error) {
        console.error('Get payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment',
            error: error.message,
        });
    }
};

/**
 * Handle successful payment (called by webhook)
 * Internal function - not exposed as route
 */
export const handleSuccessfulPayment = async (paymentIntentId) => {
    try {
        // Find payment by Stripe payment intent ID
        const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });

        if (!payment) {
            throw new Error('Payment not found for payment intent: ' + paymentIntentId);
        }

        // Check if already processed
        if (payment.status === 'completed') {
            console.log('Payment already processed:', paymentIntentId);
            return payment;
        }

        // If it's a course payment, enroll user
        if (payment.type === 'course' && payment.course) {
            await enrollUserInCourse(
                payment.user.toString(),
                payment.course.toString(),
                payment._id.toString()
            );
        }

        return payment;
    } catch (error) {
        console.error('Handle successful payment error:', error);
        throw error;
    }
};

export default {
    createCheckoutSession,
    getPaymentHistory,
    getPaymentById,
    handleSuccessfulPayment,
};
