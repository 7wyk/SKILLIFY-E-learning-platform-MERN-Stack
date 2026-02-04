import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
    {
        // User Reference
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        // Plan Details
        plan: {
            type: String,
            enum: ['monthly', 'yearly'],
            required: true,
        },
        price: {
            type: Number,
            required: true,
        },

        // Status
        status: {
            type: String,
            enum: ['active', 'cancelled', 'expired', 'past_due'],
            default: 'active',
        },

        // Dates
        startDate: {
            type: Date,
            required: true,
            default: Date.now,
        },
        endDate: {
            type: Date,
            required: true,
        },
        cancelledAt: Date,

        // Payment Gateway
        gateway: {
            type: String,
            enum: ['stripe', 'razorpay'],
            required: true,
        },

        // Stripe Details
        stripeCustomerId: String,
        stripeSubscriptionId: String,
        stripePriceId: String,

        // Razorpay Details
        razorpaySubscriptionId: String,
        razorpayPlanId: String,

        // Auto-renewal
        autoRenew: {
            type: Boolean,
            default: true,
        },

        // Payment History
        payments: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Payment',
            },
        ],

        // Benefits
        benefits: {
            unlimitedCourses: {
                type: Boolean,
                default: true,
            },
            downloadCertificates: {
                type: Boolean,
                default: true,
            },
            prioritySupport: {
                type: Boolean,
                default: true,
            },
        },
    },
    {
        timestamps: true,
    }
);

// Check if subscription is active
subscriptionSchema.methods.isActive = function () {
    return this.status === 'active' && new Date() < this.endDate;
};

// Calculate end date based on plan
subscriptionSchema.pre('save', function (next) {
    if (this.isNew && !this.endDate) {
        const start = this.startDate || new Date();
        const end = new Date(start);

        if (this.plan === 'monthly') {
            end.setMonth(end.getMonth() + 1);
        } else if (this.plan === 'yearly') {
            end.setFullYear(end.getFullYear() + 1);
        }

        this.endDate = end;
    }
    next();
});

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;
