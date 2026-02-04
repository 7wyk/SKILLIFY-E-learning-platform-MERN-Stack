import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for AI quiz generation endpoints
 * Limits: 10 requests per hour per user
 */
export const aiRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 requests per hour
    message: {
        success: false,
        message: 'Too many AI quiz generation requests. Please try again in an hour.',
        retryAfter: '1 hour'
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
    // Use user ID as key for per-user limiting
    keyGenerator: (req) => {
        return req.user?._id?.toString() || req.ip;
    },
    // Skip rate limiting for admins (optional)
    skip: (req) => {
        return req.user?.role === 'admin';
    },
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'AI quiz generation rate limit exceeded. You can generate up to 10 quizzes per hour.',
            retryAfter: '1 hour',
            limit: 10,
            windowMs: 3600000
        });
    }
});

/**
 * Daily rate limiter (optional - for additional protection)
 * Limits: 50 requests per day per user
 */
export const aiDailyRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    max: 50,
    message: {
        success: false,
        message: 'Daily AI quiz generation limit reached. Please try again tomorrow.',
        retryAfter: '24 hours'
    },
    keyGenerator: (req) => {
        return req.user?._id?.toString() || req.ip;
    },
    skip: (req) => {
        return req.user?.role === 'admin';
    }
});

export default {
    aiRateLimiter,
    aiDailyRateLimiter
};
