import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
    {
        // User Reference
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        // Payment Type
        type: {
            type: String,
            enum: ['course', 'subscription'],
            required: true,
        },

        // Course Payment
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
        },

        // Subscription Payment
        subscription: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Subscription',
        },

        // Payment Details
        amount: {
            type: Number,
            required: true,
        },
        currency: {
            type: String,
            default: 'USD',
        },
        status: {
            type: String,
            enum: ['pending', 'completed', 'failed', 'refunded'],
            default: 'pending',
        },

        // Payment Gateway
        gateway: {
            type: String,
            enum: ['stripe', 'razorpay'],
            required: true,
        },

        // Stripe Details
        stripePaymentIntentId: String,
        stripeChargeId: String,

        // Razorpay Details
        razorpayOrderId: String,
        razorpayPaymentId: String,

        // Invoice
        invoiceNumber: {
            type: String,
            unique: true,
        },
        invoiceUrl: String,

        // Metadata
        metadata: {
            type: Map,
            of: String,
        },

        // Timestamps
        paidAt: Date,
        refundedAt: Date,
    },
    {
        timestamps: true,
    }
);

// Generate invoice number
paymentSchema.pre('save', async function (next) {
    if (!this.invoiceNumber && this.status === 'completed') {
        const count = await mongoose.model('Payment').countDocuments();
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        this.invoiceNumber = `INV-${year}${month}-${String(count + 1).padStart(6, '0')}`;
    }
    next();
});

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
