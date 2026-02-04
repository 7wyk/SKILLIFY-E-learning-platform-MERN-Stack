import jwt from 'jsonwebtoken';
import config from '../config/config.js';

/**
 * Generate JWT access token
 * @param {Object} payload - User data to encode
 * @returns {String} JWT token
 */
export const generateAccessToken = (payload) => {
    return jwt.sign(payload, config.jwt.accessSecret, {
        expiresIn: config.jwt.accessExpire,
    });
};

/**
 * Generate JWT refresh token
 * @param {Object} payload - User data to encode
 * @returns {String} JWT token
 */
export const generateRefreshToken = (payload) => {
    return jwt.sign(payload, config.jwt.refreshSecret, {
        expiresIn: config.jwt.refreshExpire,
    });
};

/**
 * Verify JWT access token
 * @param {String} token - JWT token
 * @returns {Object} Decoded payload
 */
export const verifyAccessToken = (token) => {
    try {
        return jwt.verify(token, config.jwt.accessSecret);
    } catch (error) {
        throw new Error('Invalid or expired access token');
    }
};

/**
 * Verify JWT refresh token
 * @param {String} token - JWT token
 * @returns {Object} Decoded payload
 */
export const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, config.jwt.refreshSecret);
    } catch (error) {
        throw new Error('Invalid or expired refresh token');
    }
};

/**
 * Generate email verification token
 * @param {String} userId - User ID
 * @returns {String} JWT token
 */
export const generateEmailVerificationToken = (userId) => {
    return jwt.sign({ userId, type: 'email-verification' }, config.jwt.accessSecret, {
        expiresIn: '24h',
    });
};

/**
 * Generate password reset token
 * @param {String} userId - User ID
 * @returns {String} JWT token
 */
export const generatePasswordResetToken = (userId) => {
    return jwt.sign({ userId, type: 'password-reset' }, config.jwt.accessSecret, {
        expiresIn: '1h',
    });
};
