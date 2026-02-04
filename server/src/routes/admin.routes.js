import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
    getAllUsers,
    updateUserRole,
    updateUserStatus,
    getPendingInstructors,
    approveInstructor,
    rejectInstructor,
    getAllCourses,
    toggleCourseStatus,
    deleteCourse
} from '../controllers/admin.controller.js';
import {
    getAdminOverview,
    getAdminRevenue,
    getAdminUsers,
    getAdminCourses
} from '../controllers/analytics.controller.js';

const router = express.Router();

/**
 * ==============================
 * USER MANAGEMENT ROUTES
 * ==============================
 */

// List all users
router.get('/users', protect, authorize('admin'), getAllUsers);

// Change user role
router.put('/users/:id/role', protect, authorize('admin'), updateUserRole);

// Block/Unblock user (update status)
router.put('/users/:id/status', protect, authorize('admin'), updateUserStatus);


/**
 * ==============================
 * INSTRUCTOR APPROVAL ROUTES
 * ==============================
 */

// Get pending applications
router.get('/instructors/pending', protect, authorize('admin'), getPendingInstructors);

// Approve instructor
router.post('/instructors/:id/approve', protect, authorize('admin'), approveInstructor);

// Reject instructor
router.post('/instructors/:id/reject', protect, authorize('admin'), rejectInstructor);


/**
 * ==============================
 * COURSE MODERATION ROUTES
 * ==============================
 */

// Get all courses (with filters)
router.get('/courses', protect, authorize('admin'), getAllCourses);

// Unpublish/Publish course (Moderation)
router.put('/courses/:id/unpublish', protect, authorize('admin'), toggleCourseStatus);

// Force delete course
router.delete('/courses/:id', protect, authorize('admin'), deleteCourse);


/**
 * ==============================
 * PLATFORM ANALYTICS ROUTES
 * ==============================
 */

// Overview analytics (Total users, courses, subscribers)
router.get('/analytics/overview', protect, authorize('admin'), getAdminOverview);

// Revenue analytics
router.get('/analytics/revenue', protect, authorize('admin'), getAdminRevenue);

// User usage/growth stats
router.get('/analytics/usage', protect, authorize('admin'), getAdminUsers);

// Course performance stats
router.get('/analytics/courses', protect, authorize('admin'), getAdminCourses);

export default router;
