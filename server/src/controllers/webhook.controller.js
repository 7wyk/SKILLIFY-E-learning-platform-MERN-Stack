import { verifyWebhook } from '../services/payment.service.js';
import { handleSuccessfulPayment } from './payment.controller.js';
import { handleSubscriptionEvent } from './subscription.controller.js';
import { handleFailedPayment } from '../utils/transaction.util.js';
import Payment from '../models/Payment.js';

/**
 * Handle Stripe webhook events
 * POST /api/webhooks/stripe
 */
export const handleStripeWebhook = async (req, res) => {
    const signature = req.headers['stripe-signature'];

    try {
        // Verify webhook signature
        const event = verifyWebhook(req.body, signature);

        console.log('Webhook received:', event.type);

        // Handle different event types
        switch (event.type) {
            case 'payment_intent.succeeded':
                await handlePaymentIntentSucceeded(event.data.object);
                break;

            case 'payment_intent.payment_failed':
                await handlePaymentIntentFailed(event.data.object);
                break;

            case 'invoice.paid':
                await handleInvoicePaid(event.data.object);
                break;

            case 'invoice.payment_failed':
                await handleInvoicePaymentFailed(event.data.object);
                break;

            case 'customer.subscription.updated':
                await handleSubscriptionEvent(event, event.data.object);
                break;

            case 'customer.subscription.deleted':
                await handleSubscriptionEvent(event, event.data.object);
                break;

            default:
                console.log('Unhandled event type:', event.type);
        }

        // Return 200 to acknowledge receipt
        res.status(200).json({ received: true });
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(400).json({
            success: false,
            message: 'Webhook error',
            error: error.message,
        });
    }
};

/**
 * Handle payment_intent.succeeded event
 * @param {Object} paymentIntent - Stripe payment intent object
 */
const handlePaymentIntentSucceeded = async (paymentIntent) => {
    try {
        console.log('Payment succeeded:', paymentIntent.id);

        // Find payment by Stripe payment intent ID
        const payment = await Payment.findOne({
            stripePaymentIntentId: paymentIntent.id,
        });

        if (!payment) {
            console.error('Payment not found for payment intent:', paymentIntent.id);
            return;
        }

        // Check if already processed (idempotency)
        if (payment.status === 'completed') {
            console.log('Payment already processed:', paymentIntent.id);
            return;
        }

        // Handle based on payment type
        if (payment.type === 'course') {
            await handleSuccessfulPayment(paymentIntent.id);
        } else if (payment.type === 'subscription') {
            // Subscription payments are handled by invoice.paid event
            console.log('Subscription payment will be handled by invoice.paid event');
        }

        console.log('Payment processed successfully:', paymentIntent.id);
    } catch (error) {
        console.error('Handle payment intent succeeded error:', error);
        throw error;
    }
};

/**
 * Handle payment_intent.payment_failed event
 * @param {Object} paymentIntent - Stripe payment intent object
 */
const handlePaymentIntentFailed = async (paymentIntent) => {
    try {
        console.log('Payment failed:', paymentIntent.id);

        const payment = await Payment.findOne({
            stripePaymentIntentId: paymentIntent.id,
        });

        if (!payment) {
            console.error('Payment not found for payment intent:', paymentIntent.id);
            return;
        }

        await handleFailedPayment(payment._id.toString());

        console.log('Failed payment recorded:', paymentIntent.id);
    } catch (error) {
        console.error('Handle payment intent failed error:', error);
        throw error;
    }
};

/**
 * Handle invoice.paid event (for subscriptions)
 * @param {Object} invoice - Stripe invoice object
 */
const handleInvoicePaid = async (invoice) => {
    try {
        console.log('Invoice paid:', invoice.id);

        // Find payment by payment intent ID
        const payment = await Payment.findOne({
            stripePaymentIntentId: invoice.payment_intent,
        });

        if (!payment) {
            console.error('Payment not found for invoice:', invoice.id);
            return;
        }

        // If it's a subscription payment, activate subscription
        if (payment.type === 'subscription' && payment.subscription) {
            const { activateSubscription } = await import('../utils/transaction.util.js');
            await activateSubscription(
                payment.subscription.toString(),
                payment._id.toString()
            );
        }

        console.log('Invoice processed successfully:', invoice.id);
    } catch (error) {
        console.error('Handle invoice paid error:', error);
        throw error;
    }
};

/**
 * Handle invoice.payment_failed event
 * @param {Object} invoice - Stripe invoice object
 */
const handleInvoicePaymentFailed = async (invoice) => {
    try {
        console.log('Invoice payment failed:', invoice.id);

        const payment = await Payment.findOne({
            stripePaymentIntentId: invoice.payment_intent,
        });

        if (!payment) {
            console.error('Payment not found for invoice:', invoice.id);
            return;
        }

        await handleFailedPayment(payment._id.toString());

        console.log('Failed invoice payment recorded:', invoice.id);
    } catch (error) {
        console.error('Handle invoice payment failed error:', error);
        throw error;
    }
};

export default {
    handleStripeWebhook,
};
