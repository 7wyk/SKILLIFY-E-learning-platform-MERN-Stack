import Stripe from 'stripe';
import config from '../config/config.js';

// Initialize Stripe
const stripe = new Stripe(config.stripe.secretKey);

/**
 * Create Stripe customer
 * @param {Object} user - User object
 * @returns {Object} Stripe customer
 */
export const createCustomer = async (user) => {
    try {
        const customer = await stripe.customers.create({
            email: user.email,
            name: user.name,
            metadata: {
                userId: user._id.toString(),
            },
        });

        return customer;
    } catch (error) {
        console.error('Stripe create customer error:', error);
        throw new Error('Failed to create payment customer');
    }
};

/**
 * Create payment intent for course purchase
 * @param {Object} options - Payment options
 * @returns {Object} Payment intent
 */
export const createCoursePayment = async (options) => {
    const { amount, currency = 'usd', courseId, userId, userEmail } = options;

    try {
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency,
            metadata: {
                type: 'course',
                courseId,
                userId,
            },
            receipt_email: userEmail,
        });

        return paymentIntent;
    } catch (error) {
        console.error('Stripe payment intent error:', error);
        throw new Error('Failed to create payment intent');
    }
};

/**
 * Create subscription
 * @param {Object} options - Subscription options
 * @returns {Object} Subscription
 */
export const createSubscription = async (options) => {
    const { customerId, priceId, userId } = options;

    try {
        const subscription = await stripe.subscriptions.create({
            customer: customerId,
            items: [{ price: priceId }],
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            expand: ['latest_invoice.payment_intent'],
            metadata: {
                userId,
            },
        });

        return subscription;
    } catch (error) {
        console.error('Stripe subscription error:', error);
        throw new Error('Failed to create subscription');
    }
};

/**
 * Cancel subscription
 * @param {String} subscriptionId - Stripe subscription ID
 * @returns {Object} Cancelled subscription
 */
export const cancelSubscription = async (subscriptionId) => {
    try {
        const subscription = await stripe.subscriptions.cancel(subscriptionId);
        return subscription;
    } catch (error) {
        console.error('Stripe cancel subscription error:', error);
        throw new Error('Failed to cancel subscription');
    }
};

/**
 * Create Stripe price for subscription plans
 * @param {Object} options - Price options
 * @returns {Object} Price
 */
export const createPrice = async (options) => {
    const { amount, interval, productName } = options;

    try {
        // Create product first
        const product = await stripe.products.create({
            name: productName,
        });

        // Create price
        const price = await stripe.prices.create({
            product: product.id,
            unit_amount: Math.round(amount * 100),
            currency: 'usd',
            recurring: { interval }, // 'month' or 'year'
        });

        return price;
    } catch (error) {
        console.error('Stripe create price error:', error);
        throw new Error('Failed to create price');
    }
};

/**
 * Verify webhook signature
 * @param {String} payload - Request body
 * @param {String} signature - Stripe signature header
 * @returns {Object} Event
 */
export const verifyWebhook = (payload, signature) => {
    try {
        const event = stripe.webhooks.constructEvent(
            payload,
            signature,
            config.stripe.webhookSecret
        );
        return event;
    } catch (error) {
        console.error('Webhook verification error:', error);
        throw new Error('Invalid webhook signature');
    }
};

/**
 * Retrieve payment intent
 * @param {String} paymentIntentId - Payment intent ID
 * @returns {Object} Payment intent
 */
export const retrievePaymentIntent = async (paymentIntentId) => {
    try {
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        return paymentIntent;
    } catch (error) {
        console.error('Retrieve payment intent error:', error);
        throw new Error('Failed to retrieve payment intent');
    }
};

/**
 * Create refund
 * @param {String} paymentIntentId - Payment intent ID
 * @returns {Object} Refund
 */
export const createRefund = async (paymentIntentId) => {
    try {
        const refund = await stripe.refunds.create({
            payment_intent: paymentIntentId,
        });
        return refund;
    } catch (error) {
        console.error('Stripe refund error:', error);
        throw new Error('Failed to create refund');
    }
};

export default {
    createCustomer,
    createCoursePayment,
    createSubscription,
    cancelSubscription,
    createPrice,
    verifyWebhook,
    retrievePaymentIntent,
    createRefund,
};
