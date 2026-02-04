import express from 'express';
import {
    register,
    login,
    verifyEmail,
    refreshToken,
    logout,
    forgotPassword,
    resetPassword,
    getCurrentUser,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate, schemas } from '../middleware/validation.middleware.js';
import { authRateLimiter } from '../middleware/security.middleware.js';

const router = express.Router();

// Public routes
router.post('/register', authRateLimiter, validate(schemas.register), register);
router.post('/login', authRateLimiter, validate(schemas.login), login);
router.post('/verify-email', validate(schemas.verifyEmail), verifyEmail);
router.post('/forgot-password', authRateLimiter, validate(schemas.forgotPassword), forgotPassword);
router.post('/reset-password', validate(schemas.resetPassword), resetPassword);
router.post('/refresh-token', refreshToken);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getCurrentUser);

export default router;
