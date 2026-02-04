import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt.util.js';

const userSchema = new mongoose.Schema(
    {
        // Basic Info
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            maxlength: [100, 'Name cannot exceed 100 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            select: false, // Don't return password by default
        },

        // Role-based access
        role: {
            type: String,
            enum: ['student', 'instructor', 'admin'],
            default: 'student',
        },

        // Profile
        avatar: {
            type: String,
            default: 'https://ui-avatars.com/api/?name=User&background=CDFF00&color=000',
        },
        bio: {
            type: String,
            maxlength: [500, 'Bio cannot exceed 500 characters'],
        },

        // Email verification
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        emailVerificationToken: String,

        // Password reset
        passwordResetToken: String,
        passwordResetExpires: Date,

        // Instructor-specific fields
        instructorApproved: {
            type: Boolean,
            default: false,
        },
        expertise: [String], // Areas of expertise
        totalEarnings: {
            type: Number,
            default: 0,
        },

        // Student-specific fields
        enrolledCourses: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Course',
            },
        ],
        learningStreak: {
            type: Number,
            default: 0,
        },
        lastActivityDate: Date,

        // Subscription
        subscription: {
            plan: {
                type: String,
                enum: ['none', 'monthly', 'yearly'],
                default: 'none',
            },
            status: {
                type: String,
                enum: ['active', 'inactive', 'cancelled'],
                default: 'inactive',
            },
            startDate: Date,
            endDate: Date,
            stripeCustomerId: String,
            stripeSubscriptionId: String,
        },

        // Account status
        isActive: {
            type: Boolean,
            default: true,
        },

        // Refresh tokens (for JWT rotation)
        refreshTokens: [
            {
                token: String,
                createdAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
    },
    {
        timestamps: true,
    }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Generate tokens
userSchema.methods.generateTokens = function () {
    const payload = {
        userId: this._id,
        email: this.email,
        role: this.role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return { accessToken, refreshToken };
};

// Remove sensitive data from JSON response
userSchema.methods.toJSON = function () {
    const user = this.toObject();
    delete user.password;
    delete user.refreshTokens;
    delete user.emailVerificationToken;
    delete user.passwordResetToken;
    delete user.passwordResetExpires;
    return user;
};

const User = mongoose.model('User', userSchema);

export default User;
