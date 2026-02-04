import User from '../models/User.js';
import {
    generateEmailVerificationToken,
    generatePasswordResetToken,
    verifyAccessToken,
    verifyRefreshToken,
} from '../utils/jwt.util.js';
import {
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendWelcomeEmail,
} from '../services/email.service.js';

/**
 * Register new user
 * POST /api/auth/register
 */
export const register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists',
            });
        }

        // Create user
        const user = await User.create({
            name,
            email,
            password,
            role: role || 'student',
        });

        // Generate email verification token
        const verificationToken = generateEmailVerificationToken(user._id);
        user.emailVerificationToken = verificationToken;

        // Auto-verify for development (disable email requirement)
        user.isEmailVerified = true;
        await user.save();

        // Send verification email (disabled for development)
        // await sendVerificationEmail(user, verificationToken);

        res.status(201).json({
            success: true,
            message: 'Registration successful! Please check your email to verify your account.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message,
        });
    }
};

/**
 * Login user
 * POST /api/auth/login
 */
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user with password field
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password',
            });
        }

        // Check password
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password',
            });
        }

        // Check if email is verified (disabled for development)
        // if (!user.isEmailVerified) {
        //     return res.status(403).json({
        //         success: false,
        //         message: 'Please verify your email before logging in',
        //     });
        // }

        // Check if account is active
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account has been deactivated',
            });
        }

        // Generate tokens
        const { accessToken, refreshToken } = user.generateTokens();

        // Save refresh token
        user.refreshTokens.push({ token: refreshToken });
        await user.save();

        // Set cookies
        res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000, // 15 minutes
        });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
            },
            tokens: {
                accessToken,
                refreshToken,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: error.message,
        });
    }
};

/**
 * Verify email
 * POST /api/auth/verify-email
 */
export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;

        // Verify token
        const decoded = verifyAccessToken(token);

        if (decoded.type !== 'email-verification') {
            return res.status(400).json({
                success: false,
                message: 'Invalid verification token',
            });
        }

        // Find user
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email already verified',
            });
        }

        // Update user
        user.isEmailVerified = true;
        user.emailVerificationToken = undefined;
        await user.save();

        // Send welcome email
        await sendWelcomeEmail(user);

        res.json({
            success: true,
            message: 'Email verified successfully!',
        });
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(400).json({
            success: false,
            message: 'Email verification failed',
            error: error.message,
        });
    }
};

/**
 * Refresh access token
 * POST /api/auth/refresh-token
 */
export const refreshToken = async (req, res) => {
    try {
        const { refreshToken: token } = req.body || req.cookies;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Refresh token required',
            });
        }

        // Verify refresh token
        const decoded = verifyRefreshToken(token);

        // Find user and check if refresh token exists
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found',
            });
        }

        const tokenExists = user.refreshTokens.some((rt) => rt.token === token);
        if (!tokenExists) {
            return res.status(401).json({
                success: false,
                message: 'Invalid refresh token',
            });
        }

        // Generate new tokens
        const { accessToken, refreshToken: newRefreshToken } = user.generateTokens();

        // Atomically replace the specific refresh token
        // Use findOneAndUpdate to avoid VersionError race conditions
        const updatedUser = await User.findOneAndUpdate(
            { _id: user._id, 'refreshTokens.token': token },
            {
                $set: { 'refreshTokens.$.token': newRefreshToken }
            },
            { new: true }
        );

        if (!updatedUser) {
            // If update failed (token used concurrently?), handle gracefully
            // Fallback: just push the new one if the old one was gone (edge case)
            // or return error to force re-login
            return res.status(401).json({
                success: false,
                message: 'Token refresh failed. Please login again.',
            });
        }

        res.json({
            success: true,
            accessToken,
            refreshToken: newRefreshToken,
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(401).json({
            success: false,
            message: 'Token refresh failed',
            error: error.message,
        });
    }
};

/**
 * Logout user
 * POST /api/auth/logout
 */
export const logout = async (req, res) => {
    try {
        const { refreshToken: token } = req.body || req.cookies;

        if (token && req.user) {
            // Remove refresh token from database
            await User.findByIdAndUpdate(req.user._id, {
                $pull: { refreshTokens: { token } },
            });
        }

        // Clear cookies
        res.clearCookie('accessToken');
        res.clearCookie('refreshToken');

        res.json({
            success: true,
            message: 'Logout successful',
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Logout failed',
            error: error.message,
        });
    }
};

/**
 * Forgot password
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            // Don't reveal if user exists
            return res.json({
                success: true,
                message: 'If an account exists, a password reset email has been sent',
            });
        }

        // Generate reset token
        const resetToken = generatePasswordResetToken(user._id);
        user.passwordResetToken = resetToken;
        user.passwordResetExpires = Date.now() + 3600000; // 1 hour
        await user.save();

        // Send reset email
        await sendPasswordResetEmail(user, resetToken);

        res.json({
            success: true,
            message: 'If an account exists, a password reset email has been sent',
        });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Password reset request failed',
            error: error.message,
        });
    }
};

/**
 * Reset password
 * POST /api/auth/reset-password
 */
export const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;

        // Verify token
        const decoded = verifyAccessToken(token);

        if (decoded.type !== 'password-reset') {
            return res.status(400).json({
                success: false,
                message: 'Invalid reset token',
            });
        }

        // Find user
        const user = await User.findById(decoded.userId);
        if (!user || !user.passwordResetToken || user.passwordResetExpires < Date.now()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token',
            });
        }

        // Update password
        user.password = password;
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        await user.save();

        res.json({
            success: true,
            message: 'Password reset successful',
        });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(400).json({
            success: false,
            message: 'Password reset failed',
            error: error.message,
        });
    }
};

/**
 * Get current user
 * GET /api/auth/me
 */
export const getCurrentUser = async (req, res) => {
    try {
        res.json({
            success: true,
            user: req.user,
        });
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get user',
            error: error.message,
        });
    }
};
