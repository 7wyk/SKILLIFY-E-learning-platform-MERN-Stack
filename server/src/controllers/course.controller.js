import Course from '../models/Course.js';
import User from '../models/User.js';
import storageService from '../services/storage.service.js';
import Progress from '../models/Progress.js';

/**
 * Create a new course
 * POST /api/courses
 */
export const createCourse = async (req, res) => {
    try {
        // Add user to req.body.instructor
        req.body.instructor = req.user._id;

        const course = await Course.create(req.body);

        res.status(201).json({
            success: true,
            data: course,
        });
    } catch (error) {
        console.error('Create course error:', error);
        res.status(400).json({
            success: false,
            message: 'Failed to create course',
            error: error.message,
        });
    }
};

/**
 * Get all courses (Public)
 * GET /api/courses
 */
export const getCourses = async (req, res) => {
    try {
        let query;

        // Copy req.query
        const reqQuery = { ...req.query };

        // Fields to exclude
        const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
        removeFields.forEach((param) => delete reqQuery[param]);

        // Create query string
        let queryStr = JSON.stringify(reqQuery);

        // Create operators ($gt, $gte, etc)
        queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, (match) => `$${match}`);

        // Finding resource
        query = Course.find(JSON.parse(queryStr)).populate('instructor', 'name avatar');

        // Search by keyword
        if (req.query.search) {
            query = query.find({
                $text: { $search: req.query.search },
            });
        }

        // Only show published courses for public
        // Implement logic: if user is not instructor/admin, only show published
        // query = query.find({ status: 'published' });

        // Select Fields
        if (req.query.select) {
            const fields = req.query.select.split(',').join(' ');
            query = query.select(fields);
        }

        // Sort
        if (req.query.sort) {
            const sortBy = req.query.sort.split(',').join(' ');
            query = query.sort(sortBy);
        } else {
            query = query.sort('-createdAt');
        }

        // Pagination
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const total = await Course.countDocuments(JSON.parse(queryStr));

        query = query.skip(startIndex).limit(limit);

        // Executing query
        const courses = await query;

        // Pagination result
        const pagination = {};

        if (endIndex < total) {
            pagination.next = {
                page: page + 1,
                limit,
            };
        }

        if (startIndex > 0) {
            pagination.prev = {
                page: page - 1,
                limit,
            };
        }

        res.status(200).json({
            success: true,
            count: courses.length,
            pagination,
            data: courses,
        });
    } catch (error) {
        console.error('Get courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get courses',
            error: error.message,
        });
    }
};

/**
 * Get single course
 * GET /api/courses/:id
 */
export const getCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id)
            .populate('instructor', 'name avatar bio')
            .populate('lessons')
            .populate('quizzes');

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        res.status(200).json({
            success: true,
            data: course,
        });
    } catch (error) {
        console.error('Get course error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get course',
            error: error.message,
        });
    }
};

/**
 * Get courses for logged in instructor
 * GET /api/courses/my-courses
 */
export const getInspectorCourses = async (req, res) => {
    try {
        const courses = await Course.find({ instructor: req.user._id });

        res.status(200).json({
            success: true,
            count: courses.length,
            data: courses,
        });
    } catch (error) {
        console.error('Get instructor courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get instructor courses',
            error: error.message,
        });
    }
};

/**
 * Update course
 * PUT /api/courses/:id
 */
export const updateCourse = async (req, res) => {
    try {
        let course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Make sure user is course owner or admin
        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this course',
            });
        }

        course = await Course.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });

        res.status(200).json({
            success: true,
            data: course,
        });
    } catch (error) {
        console.error('Update course error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update course',
            error: error.message,
        });
    }
};

/**
 * Delete course
 * DELETE /api/courses/:id
 */
export const deleteCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Make sure user is course owner or admin
        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this course',
            });
        }

        await course.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully',
        });
    } catch (error) {
        console.error('Delete course error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete course',
            error: error.message,
        });
    }
};


/**
 * Upload course thumbnail
 * POST /api/courses/:id/thumbnail
 */
export const uploadCourseThumbnail = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Make sure user is course owner or admin
        if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this course',
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload an image file',
            });
        }

        // Upload to storage (Cloudinary)
        const result = await storageService.uploadImage(req.file.path, {
            folder: 'skillify/course-thumbnails'
        });

        const imageUrl = result.url;

        // Update course thumbnail
        course.thumbnail = imageUrl;
        await course.save();

        res.status(200).json({
            success: true,
            message: 'Thumbnail uploaded successfully',
            data: { thumbnail: imageUrl },
        });
    } catch (error) {
        console.error('Upload thumbnail error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload thumbnail',
            error: error.message,
        });
    }
};

/**
 * Enroll in a course
 * POST /api/courses/:id/enroll
 */
export const enrollCourse = async (req, res) => {
    try {
        // Only students can enroll
        if (req.user.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Only students can enroll in courses',
            });
        }

        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        const user = await User.findById(req.user._id);

        // Check if already enrolled
        if (user.enrolledCourses.includes(course._id)) {
            return res.status(400).json({
                success: false,
                message: 'Already enrolled in this course',
            });
        }

        // Add to user's enrolled courses
        user.enrolledCourses.push(course._id);
        await user.save();

        // Increment course enrollment count
        course.enrollmentCount += 1;
        await course.save();

        res.status(200).json({
            success: true,
            message: 'Successfully enrolled in course',
            data: course,
        });
    } catch (error) {
        console.error('Enroll course error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to enroll in course',
            error: error.message,
        });
    }
};



/**
 * Get enrolled courses for logged in student
 * GET /api/courses/enrolled
 */
export const getEnrolledCourses = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate({
            path: 'enrolledCourses',
            populate: {
                path: 'instructor',
                select: 'name avatar',
            },
        });

        // Get progress for these courses
        const courseIds = user.enrolledCourses.map(c => c._id);
        const progressList = await Progress.find({
            user: req.user._id,
            course: { $in: courseIds }
        });

        // Map progress to courses
        const coursesWithProgress = user.enrolledCourses.map(course => {
            const courseObj = course.toObject();
            const progress = progressList.find(p => p.course.toString() === course._id.toString());
            return {
                ...courseObj,
                progress: progress ? progress.completionPercentage : 0,
                completedLessons: progress ? progress.completedLessons.length : 0 // optional
            };
        });

        res.status(200).json({
            success: true,
            count: coursesWithProgress.length,
            data: coursesWithProgress,
        });
    } catch (error) {
        console.error('Get enrolled courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get enrolled courses',
            error: error.message,
        });
    }
};

