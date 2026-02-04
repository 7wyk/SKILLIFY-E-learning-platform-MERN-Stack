import { verifyAccessToken } from '../utils/jwt.util.js';
import User from '../models/User.js';

/**
 * Middleware to verify JWT access token and attach user to request
 */
export const authenticate = async (req, res, next) => {
    try {
        // Get token from header or cookie
        let token = req.headers.authorization?.split(' ')[1]; // Bearer token

        if (!token) {
            token = req.cookies?.accessToken;
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please login.',
            });
        }

        // Verify token
        const decoded = verifyAccessToken(token);

        // Get user from database
        const user = await User.findById(decoded.userId).select('-password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found. Please login again.',
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account has been deactivated.',
            });
        }

        // Attach user to request
        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired token. Please login again.',
            error: error.message,
        });
    }
};

/**
 * Alias for authenticate (commonly used name)
 */
export const protect = authenticate;

/**
 * Optional authentication - doesn't fail if no token
 */
export const optionalAuth = async (req, res, next) => {
    try {
        let token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            token = req.cookies?.accessToken;
        }

        if (token) {
            const decoded = verifyAccessToken(token);
            const user = await User.findById(decoded.userId).select('-password');
            if (user && user.isActive) {
                req.user = user;
            }
        }
    } catch (error) {
        // Silently fail - user remains unauthenticated
    }
    next();
};

/**
 * Middleware to restrict access to specific roles
 * @param {...String} roles - Allowed roles (e.g. 'admin', 'instructor')
 */
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'User not authenticated',
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `User role ${req.user.role} is not authorized to access this route`,
            });
        }

        next();
    };
};
