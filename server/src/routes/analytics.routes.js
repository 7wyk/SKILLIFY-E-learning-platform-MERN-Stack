import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
    getInstructorAnalytics,
    getAdminOverview,
    getAdminRevenue,
    getAdminUsers,
    getAdminCourses,
    getStudentOverview,
    getStudentProgress,
    getStudentAchievements,
    getCourseOverview,
    getCourseEngagement,
    getCoursePerformance,
} from '../controllers/analytics.controller.js';

const router = express.Router();

// ============================================
// ADMIN ANALYTICS ROUTES
// ============================================

/**
 * @route   GET /api/analytics/admin/overview
 * @desc    Get platform-wide overview analytics
 * @access  Private (Admin)
 */
router.get('/admin/overview', protect, authorize('admin'), getAdminOverview);

/**
 * @route   GET /api/analytics/admin/revenue
 * @desc    Get detailed revenue analytics
 * @access  Private (Admin)
 */
router.get('/admin/revenue', protect, authorize('admin'), getAdminRevenue);

/**
 * @route   GET /api/analytics/admin/users
 * @desc    Get user analytics and trends
 * @access  Private (Admin)
 */
router.get('/admin/users', protect, authorize('admin'), getAdminUsers);

/**
 * @route   GET /api/analytics/admin/courses
 * @desc    Get course analytics and performance
 * @access  Private (Admin)
 */
router.get('/admin/courses', protect, authorize('admin'), getAdminCourses);

// ============================================
// INSTRUCTOR ANALYTICS ROUTES
// ============================================

/**
 * @route   GET /api/analytics/instructor
 * @desc    Get analytics for logged in instructor
 * @access  Private (Instructor/Admin)
 */
router.get('/instructor', protect, authorize('instructor', 'admin'), getInstructorAnalytics);

// ============================================
// STUDENT ANALYTICS ROUTES
// ============================================

/**
 * @route   GET /api/analytics/student/overview
 * @desc    Get student learning overview
 * @access  Private (Student)
 */
router.get('/student/overview', protect, getStudentOverview);

/**
 * @route   GET /api/analytics/student/progress
 * @desc    Get detailed progress for all enrolled courses
 * @access  Private (Student)
 */
router.get('/student/progress', protect, getStudentProgress);

/**
 * @route   GET /api/analytics/student/achievements
 * @desc    Get student achievements and milestones
 * @access  Private (Student)
 */
router.get('/student/achievements', protect, getStudentAchievements);

// ============================================
// COURSE ANALYTICS ROUTES
// ============================================

/**
 * @route   GET /api/analytics/course/:courseId/overview
 * @desc    Get course overview analytics
 * @access  Public (basic info), Private for detailed stats
 */
router.get('/course/:courseId/overview', protect, getCourseOverview);

/**
 * @route   GET /api/analytics/course/:courseId/engagement
 * @desc    Get student engagement analytics for a course
 * @access  Private (Instructor/Admin - course owner only)
 */
router.get('/course/:courseId/engagement', protect, authorize('instructor', 'admin'), getCourseEngagement);

/**
 * @route   GET /api/analytics/course/:courseId/performance
 * @desc    Get course performance analytics (quiz scores, lesson completion)
 * @access  Private (Instructor/Admin - course owner only)
 */
router.get('/course/:courseId/performance', protect, authorize('instructor', 'admin'), getCoursePerformance);

export default router;

