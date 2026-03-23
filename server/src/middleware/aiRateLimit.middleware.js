import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for AI assistant and flashcard endpoints
 * Limits: 10 requests per hour per user
 */
export const aiAssistantRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 requests per hour per user
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?._id?.toString() || req.ip,
    skip: (req) => req.user?.role === 'admin',
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'AI request rate limit exceeded. You can make up to 10 AI requests per hour.',
            retryAfter: '1 hour',
            limit: 10,
            windowMs: 3600000,
        });
    },
});

/**
 * Rate limiter for legacy AI quiz generation endpoints
 * Limits: 10 requests per hour per user
 */
export const aiRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: {
        success: false,
        message: 'Too many AI quiz generation requests. Please try again in an hour.',
        retryAfter: '1 hour',
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?._id?.toString() || req.ip,
    skip: (req) => req.user?.role === 'admin',
    handler: (req, res) => {
        res.status(429).json({
            success: false,
            message: 'AI rate limit exceeded. You can make up to 10 requests per hour.',
            retryAfter: '1 hour',
            limit: 10,
            windowMs: 3600000,
        });
    },
});

/**
 * Daily rate limiter for additional protection
 * Limits: 50 requests per day per user
 */
export const aiDailyRateLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    max: 50,
    message: {
        success: false,
        message: 'Daily AI limit reached. Please try again tomorrow.',
        retryAfter: '24 hours',
    },
    keyGenerator: (req) => req.user?._id?.toString() || req.ip,
    skip: (req) => req.user?.role === 'admin',
});

export default { aiAssistantRateLimiter, aiRateLimiter, aiDailyRateLimiter };
