import { createClient } from 'redis';
import config from '../config/config.js';

// Create Redis client
const redisClient = createClient({
    url: config.redis.url,
});

redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
    console.log('✅ Redis connected');
});

// Connect to Redis
let isConnected = false;

export const connectRedis = async () => {
    if (!isConnected) {
        try {
            await redisClient.connect();
            isConnected = true;
        } catch (error) {
            console.error('Redis connection failed:', error);
            // Continue without Redis if connection fails
        }
    }
};

/**
 * Set cache with expiration
 * @param {String} key - Cache key
 * @param {*} value - Value to cache
 * @param {Number} ttl - Time to live in seconds (default: 1 hour)
 */
export const setCache = async (key, value, ttl = 3600) => {
    if (!isConnected) return;

    try {
        const serialized = JSON.stringify(value);
        await redisClient.setEx(key, ttl, serialized);
    } catch (error) {
        console.error('Redis set error:', error);
    }
};

/**
 * Get cached value
 * @param {String} key - Cache key
 * @returns {*} Cached value or null
 */
export const getCache = async (key) => {
    if (!isConnected) return null;

    try {
        const cached = await redisClient.get(key);
        return cached ? JSON.parse(cached) : null;
    } catch (error) {
        console.error('Redis get error:', error);
        return null;
    }
};

/**
 * Delete cache
 * @param {String} key - Cache key
 */
export const deleteCache = async (key) => {
    if (!isConnected) return;

    try {
        await redisClient.del(key);
    } catch (error) {
        console.error('Redis delete error:', error);
    }
};

/**
 * Clear all cache with pattern
 * @param {String} pattern - Key pattern (e.g., 'user:*')
 */
export const clearCachePattern = async (pattern) => {
    if (!isConnected) return;

    try {
        const keys = await redisClient.keys(pattern);
        if (keys.length > 0) {
            await redisClient.del(keys);
        }
    } catch (error) {
        console.error('Redis clear pattern error:', error);
    }
};

/**
 * Cache middleware for Express routes
 * @param {Number} ttl - Time to live in seconds
 */
export const cacheMiddleware = (ttl = 3600) => {
    return async (req, res, next) => {
        if (!isConnected) return next();

        const key = `cache:${req.originalUrl}`;

        try {
            const cached = await getCache(key);
            if (cached) {
                return res.json(cached);
            }

            // Override res.json to cache the response
            const originalJson = res.json.bind(res);
            res.json = (data) => {
                setCache(key, data, ttl);
                return originalJson(data);
            };

            next();
        } catch (error) {
            console.error('Cache middleware error:', error);
            next();
        }
    };
};

export default {
    connectRedis,
    setCache,
    getCache,
    deleteCache,
    clearCachePattern,
    cacheMiddleware,
    client: redisClient,
};
