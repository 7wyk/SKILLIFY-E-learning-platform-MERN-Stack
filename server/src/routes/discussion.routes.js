import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { discussionRateLimiter } from '../middleware/security.middleware.js';
import {
    createMessage,
    getMessages,
    getReplies,
    updateMessage,
    deleteMessage,
    likeMessage,
    pinMessage,
    resolveMessage,
} from '../controllers/discussion.controller.js';

const router = express.Router();

/**
 * @route   POST /api/discussions
 * @desc    Post a message to course discussion
 * @access  Private
 */
router.post(
    '/',
    protect,
    discussionRateLimiter,
    createMessage
);

/**
 * @route   GET /api/discussions/course/:courseId
 * @desc    Get top-level messages for a course
 * @access  Private
 */
router.get(
    '/course/:courseId',
    protect,
    getMessages
);

/**
 * @route   GET /api/discussions/:id/replies
 * @desc    Get replies for a specific message
 * @access  Private
 */
router.get(
    '/:id/replies',
    protect,
    getReplies
);

/**
 * @route   PUT /api/discussions/:id
 * @desc    Update a message
 * @access  Private (Author only)
 */
router.put(
    '/:id',
    protect,
    updateMessage
);

/**
 * @route   DELETE /api/discussions/:id
 * @desc    Delete a message
 * @access  Private (Author/Instructor/Admin)
 */
router.delete(
    '/:id',
    protect,
    deleteMessage
);

/**
 * @route   POST /api/discussions/:id/like
 * @desc    Like/Unlike a message
 * @access  Private
 */
router.post(
    '/:id/like',
    protect,
    likeMessage
);

/**
 * @route   POST /api/discussions/:id/pin
 * @desc    Pin/Unpin a message
 * @access  Private (Instructor/Admin)
 */
router.post(
    '/:id/pin',
    protect,
    authorize('instructor', 'admin'),
    pinMessage
);

/**
 * @route   POST /api/discussions/:id/resolve
 * @desc    Mark/Unmark message as resolved
 * @access  Private (Instructor/Admin)
 */
router.post(
    '/:id/resolve',
    protect,
    authorize('instructor', 'admin'),
    resolveMessage
);

export default router;
