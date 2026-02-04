import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import {
    createCustomer,
    createSubscription,
    cancelSubscription as cancelStripeSubscription,
} from '../services/payment.service.js';
import { activateSubscription, cancelSubscriptionTransaction } from '../utils/transaction.util.js';

// Subscription plan configurations
const SUBSCRIPTION_PLANS = {
    monthly: {
        name: 'Monthly Pro',
        price: 29.99,
        interval: 'month',
        priceId: process.env.STRIPE_MONTHLY_PRICE_ID || 'price_monthly',
        features: [
            'Unlimited course access',
            'Download certificates',
            'Priority support',
            'Offline viewing',
        ],
    },
    yearly: {
        name: 'Yearly Pro',
        price: 299.99,
        interval: 'year',
        priceId: process.env.STRIPE_YEARLY_PRICE_ID || 'price_yearly',
        features: [
            'Unlimited course access',
            'Download certificates',
            'Priority support',
            'Offline viewing',
            '2 months free (vs monthly)',
        ],
    },
};

/**
 * Get available subscription plans
 * GET /api/subscriptions/plans
 */
export const getPlans = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            data: SUBSCRIPTION_PLANS,
        });
    } catch (error) {
        console.error('Get plans error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get subscription plans',
            error: error.message,
        });
    }
};

/**
 * Create subscription checkout session
 * POST /api/subscriptions/checkout
 */
export const createSubscriptionCheckout = async (req, res) => {
    try {
        const { plan } = req.body; // 'monthly' or 'yearly'
        const userId = req.user._id;

        // Validate plan
        if (!SUBSCRIPTION_PLANS[plan]) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription plan',
            });
        }

        // Check if user already has active subscription
        const existingSubscription = await Subscription.findOne({
            user: userId,
            status: 'active',
        });

        if (existingSubscription && existingSubscription.isActive()) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription',
            });
        }

        const planDetails = SUBSCRIPTION_PLANS[plan];

        // Get or create Stripe customer
        const user = await User.findById(userId);
        let stripeCustomerId = user.subscription?.stripeCustomerId;

        if (!stripeCustomerId) {
            const customer = await createCustomer(user);
            stripeCustomerId = customer.id;
            user.subscription = user.subscription || {};
            user.subscription.stripeCustomerId = stripeCustomerId;
            await user.save();
        }

        // Create subscription record
        const subscription = await Subscription.create({
            user: userId,
            plan,
            price: planDetails.price,
            status: 'pending',
            gateway: 'stripe',
            stripeCustomerId,
            stripePriceId: planDetails.priceId,
        });

        // Create payment record
        const payment = await Payment.create({
            user: userId,
            type: 'subscription',
            subscription: subscription._id,
            amount: planDetails.price,
            currency: 'usd',
            status: 'pending',
            gateway: 'stripe',
        });

        // Create Stripe subscription
        const stripeSubscription = await createSubscription({
            customerId: stripeCustomerId,
            priceId: planDetails.priceId,
            userId: userId.toString(),
        });

        // Update subscription with Stripe details
        subscription.stripeSubscriptionId = stripeSubscription.id;
        subscription.status = 'active'; // Will be confirmed by webhook
        await subscription.save();

        // Update payment with Stripe details
        payment.stripePaymentIntentId = stripeSubscription.latest_invoice.payment_intent.id;
        await payment.save();

        res.status(200).json({
            success: true,
            data: {
                subscriptionId: subscription._id,
                clientSecret: stripeSubscription.latest_invoice.payment_intent.client_secret,
                amount: planDetails.price,
                plan: planDetails.name,
            },
        });
    } catch (error) {
        console.error('Create subscription checkout error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create subscription checkout',
            error: error.message,
        });
    }
};

/**
 * Get user's active subscription
 * GET /api/subscriptions/me
 */
export const getSubscription = async (req, res) => {
    try {
        const userId = req.user._id;

        const subscription = await Subscription.findOne({
            user: userId,
            status: { $in: ['active', 'past_due'] },
        }).populate('payments', 'amount status paidAt invoiceNumber');

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found',
            });
        }

        res.status(200).json({
            success: true,
            data: {
                ...subscription.toObject(),
                isActive: subscription.isActive(),
                planDetails: SUBSCRIPTION_PLANS[subscription.plan],
            },
        });
    } catch (error) {
        console.error('Get subscription error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get subscription',
            error: error.message,
        });
    }
};

/**
 * Cancel user's subscription
 * POST /api/subscriptions/cancel
 */
export const cancelSubscription = async (req, res) => {
    try {
        const userId = req.user._id;

        const subscription = await Subscription.findOne({
            user: userId,
            status: 'active',
        });

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: 'No active subscription found',
            });
        }

        // Cancel in Stripe
        if (subscription.stripeSubscriptionId) {
            await cancelStripeSubscription(subscription.stripeSubscriptionId);
        }

        // Update in database
        await cancelSubscriptionTransaction(subscription._id.toString());

        res.status(200).json({
            success: true,
            message: 'Subscription cancelled successfully',
            data: subscription,
        });
    } catch (error) {
        console.error('Cancel subscription error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to cancel subscription',
            error: error.message,
        });
    }
};

/**
 * Handle subscription webhook events
 * Internal function - called by webhook controller
 */
export const handleSubscriptionEvent = async (event, subscription) => {
    try {
        const subscriptionId = subscription.metadata?.subscriptionId;

        if (!subscriptionId) {
            console.error('No subscription ID in metadata');
            return;
        }

        const dbSubscription = await Subscription.findById(subscriptionId);

        if (!dbSubscription) {
            console.error('Subscription not found:', subscriptionId);
            return;
        }

        switch (event.type) {
            case 'customer.subscription.updated':
                dbSubscription.status = subscription.status === 'active' ? 'active' : 'past_due';
                await dbSubscription.save();
                break;

            case 'customer.subscription.deleted':
                await cancelSubscriptionTransaction(subscriptionId);
                break;

            default:
                console.log('Unhandled subscription event:', event.type);
        }
    } catch (error) {
        console.error('Handle subscription event error:', error);
        throw error;
    }
};

export default {
    getPlans,
    createSubscriptionCheckout,
    getSubscription,
    cancelSubscription,
    handleSubscriptionEvent,
};
