import express from 'express';
import multer from 'multer';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { requireCourseOwner } from '../middleware/ownership.middleware.js';
import {
    createCourse,
    getCourses,
    getCourse,
    getInspectorCourses,
    updateCourse,
    deleteCourse,
    enrollCourse,
    getEnrolledCourses,
    uploadCourseThumbnail,
} from '../controllers/course.controller.js';

const router = express.Router();

// Configure Multer for image upload
const storage = multer.diskStorage({});
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Not an image! Please upload only images.'), false);
    }
};
const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

/**
 * @route   GET /api/courses
 * @desc    Get all courses (public with filters)
 * @access  Public
 */
router.get('/', getCourses);

/**
 * @route   GET /api/courses/my-courses
 * @desc    Get courses the logged-in instructor owns (admins see every course)
 * @access  Private (Instructor/Admin)
 */
router.get('/my-courses', protect, authorize('instructor', 'admin'), getInspectorCourses);

/**
 * @route   GET /api/courses/enrolled
 * @desc    Get logged-in student's enrolled courses
 * @access  Private
 */
router.get('/enrolled', protect, getEnrolledCourses);

/**
 * @route   GET /api/courses/:id
 * @desc    Get single course
 * @access  Public
 */
router.get('/:id', getCourse);

/**
 * @route   POST /api/courses/:id/enroll
 * @desc    Enroll the logged-in student (courses are free)
 * @access  Private (Student)
 */
router.post('/:id/enroll', protect, enrollCourse);

/**
 * @route   POST /api/courses
 * @desc    Create new course
 * @access  Private (Instructor/Admin)
 */
router.post('/', protect, authorize('instructor', 'admin'), createCourse);

/**
 * @route   PUT /api/courses/:id
 * @desc    Update course (owner or admin only)
 * @access  Private (Instructor/Admin)
 */
router.put(
    '/:id',
    protect,
    authorize('instructor', 'admin'),
    requireCourseOwner('id', { bodyField: 'courseId' }),
    updateCourse
);

/**
 * @route   DELETE /api/courses/:id
 * @desc    Delete course (owner or admin only)
 * @access  Private (Instructor/Admin)
 */
router.delete(
    '/:id',
    protect,
    authorize('instructor', 'admin'),
    requireCourseOwner('id'),
    deleteCourse
);

/**
 * @route   POST /api/courses/:id/thumbnail
 * @desc    Upload course thumbnail (owner or admin only)
 * @access  Private (Instructor/Admin)
 */
router.post(
    '/:id/thumbnail',
    protect,
    authorize('instructor', 'admin'),
    requireCourseOwner('id'),
    upload.single('thumbnail'),
    uploadCourseThumbnail
);

export default router;
