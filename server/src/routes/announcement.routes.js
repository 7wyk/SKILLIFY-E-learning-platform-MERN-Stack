import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
    createAnnouncement,
    getAnnouncements,
    updateAnnouncement,
    deleteAnnouncement,
    markAsRead,
} from '../controllers/announcement.controller.js';

const router = express.Router();

/**
 * @route   POST /api/announcements
 * @desc    Create a new announcement
 * @access  Private (Instructor/Admin)
 */
router.post(
    '/',
    protect,
    authorize('instructor', 'admin'),
    createAnnouncement
);

/**
 * @route   GET /api/announcements/course/:courseId
 * @desc    Get all announcements for a course
 * @access  Private (Enrolled students/Instructor/Admin)
 */
router.get(
    '/course/:courseId',
    protect,
    getAnnouncements
);

/**
 * @route   PUT /api/announcements/:id
 * @desc    Update an announcement
 * @access  Private (Instructor/Admin)
 */
router.put(
    '/:id',
    protect,
    authorize('instructor', 'admin'),
    updateAnnouncement
);

/**
 * @route   DELETE /api/announcements/:id
 * @desc    Delete an announcement
 * @access  Private (Instructor/Admin)
 */
router.delete(
    '/:id',
    protect,
    authorize('instructor', 'admin'),
    deleteAnnouncement
);

/**
 * @route   POST /api/announcements/:id/read
 * @desc    Mark announcement as read
 * @access  Private
 */
router.post(
    '/:id/read',
    protect,
    markAsRead
);

export default router;
