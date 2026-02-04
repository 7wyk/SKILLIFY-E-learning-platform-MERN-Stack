import mongoose from 'mongoose';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';

/**
 * Execute a MongoDB transaction
 * @param {Function} callback - Transaction operations
 * @returns {Promise} Transaction result
 */
export const executeTransaction = async (callback) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const result = await callback(session);
        await session.commitTransaction();
        return result;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Enroll user in course with transaction
 * @param {String} userId - User ID
 * @param {String} courseId - Course ID
 * @param {String} paymentId - Payment ID
 * @returns {Promise} Enrollment result
 */
export const enrollUserInCourse = async (userId, courseId, paymentId) => {
    return executeTransaction(async (session) => {
        // Update payment status
        const payment = await Payment.findByIdAndUpdate(
            paymentId,
            {
                status: 'completed',
                paidAt: new Date(),
            },
            { session, new: true }
        );

        if (!payment) {
            throw new Error('Payment not found');
        }

        // Add course to user's enrolled courses
        const user = await User.findById(userId).session(session);
        if (!user) {
            throw new Error('User not found');
        }

        // Check if already enrolled
        if (user.enrolledCourses.includes(courseId)) {
            throw new Error('User already enrolled in this course');
        }

        user.enrolledCourses.push(courseId);
        await user.save({ session });

        // Increment course enrollment count
        const course = await Course.findByIdAndUpdate(
            courseId,
            { $inc: { enrollmentCount: 1 } },
            { session, new: true }
        );

        if (!course) {
            throw new Error('Course not found');
        }

        return {
            payment,
            user,
            course,
        };
    });
};

/**
 * Activate subscription with transaction
 * @param {String} subscriptionId - Subscription ID
 * @param {String} paymentId - Payment ID
 * @returns {Promise} Activation result
 */
export const activateSubscription = async (subscriptionId, paymentId) => {
    return executeTransaction(async (session) => {
        // Update subscription status
        const subscription = await Subscription.findByIdAndUpdate(
            subscriptionId,
            {
                status: 'active',
            },
            { session, new: true }
        );

        if (!subscription) {
            throw new Error('Subscription not found');
        }

        // Update payment status
        const payment = await Payment.findByIdAndUpdate(
            paymentId,
            {
                status: 'completed',
                paidAt: new Date(),
            },
            { session, new: true }
        );

        if (!payment) {
            throw new Error('Payment not found');
        }

        // Add payment to subscription's payment history
        if (!subscription.payments.includes(paymentId)) {
            subscription.payments.push(paymentId);
            await subscription.save({ session });
        }

        return {
            subscription,
            payment,
        };
    });
};

/**
 * Cancel subscription with transaction
 * @param {String} subscriptionId - Subscription ID
 * @returns {Promise} Cancellation result
 */
export const cancelSubscriptionTransaction = async (subscriptionId) => {
    return executeTransaction(async (session) => {
        const subscription = await Subscription.findByIdAndUpdate(
            subscriptionId,
            {
                status: 'cancelled',
                cancelledAt: new Date(),
                autoRenew: false,
            },
            { session, new: true }
        );

        if (!subscription) {
            throw new Error('Subscription not found');
        }

        return subscription;
    });
};

/**
 * Handle failed payment with transaction
 * @param {String} paymentId - Payment ID
 * @returns {Promise} Update result
 */
export const handleFailedPayment = async (paymentId) => {
    return executeTransaction(async (session) => {
        const payment = await Payment.findByIdAndUpdate(
            paymentId,
            {
                status: 'failed',
            },
            { session, new: true }
        );

        if (!payment) {
            throw new Error('Payment not found');
        }

        // If it's a subscription payment, mark subscription as past_due
        if (payment.type === 'subscription' && payment.subscription) {
            await Subscription.findByIdAndUpdate(
                payment.subscription,
                { status: 'past_due' },
                { session }
            );
        }

        return payment;
    });
};

export default {
    executeTransaction,
    enrollUserInCourse,
    activateSubscription,
    cancelSubscriptionTransaction,
    handleFailedPayment,
};
