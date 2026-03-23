import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { aiAssistantRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import { askQuestion } from '../controllers/aiAssistant.controller.js';

const router = express.Router();

/**
 * @route   POST /api/ai-assistant/ask
 * @desc    Ask AI a question about a lesson
 * @access  Private (any authenticated user — enrollment check is done in controller)
 * @rateLimit 10 requests per hour per user
 */
router.post('/ask', protect, aiAssistantRateLimiter, askQuestion);

export default router;
