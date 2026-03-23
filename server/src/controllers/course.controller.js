import mongoose from 'mongoose';
import Course from '../models/Course.js';
import User from '../models/User.js';
import storageService from '../services/storage.service.js';
import Progress from '../models/Progress.js';
import Enrollment from '../models/Enrollment.js';
import { ownsCourse } from '../middleware/ownership.middleware.js';

/**
 * Fields an instructor may change on their own course.
 * Everything else (instructor, price, enrollmentCount, lessons, quizzes, rating)
 * is server-controlled — this closes the mass-assignment hole where a course
 * owner could reassign the course to another instructor or change its price.
 */
const COURSE_UPDATABLE_FIELDS = [
    'title',
    'description',
    'shortDescription',
    'category',
    'level',
    'language',
    'thumbnail',
    'requirements',
    'learningOutcomes',
    'tags',
    'status',
];

const pickUpdatable = (body = {}) => {
    const update = {};
    for (const field of COURSE_UPDATABLE_FIELDS) {
        if (body[field] !== undefined) update[field] = body[field];
    }
    return update;
};

/** Public (unauthenticated) lesson projection — never exposes video URLs. */
const PUBLIC_LESSON_FIELDS = 'title description duration order isFree thumbnail';

/**
 * Quizzes are populated on the public course page, so the answer key must be
 * removed. Without this, `GET /api/courses/:id` would hand out correctAnswer and
 * explanation to any visitor.
 */
const sanitizeQuizForPublic = (quiz) => {
    if (!quiz) return quiz;
    const plain = typeof quiz.toObject === 'function' ? quiz.toObject() : { ...quiz };

    return {
        _id: plain._id,
        title: plain.title,
        description: plain.description,
        passingScore: plain.passingScore,
        timeLimit: plain.timeLimit,
        attemptsAllowed: plain.attemptsAllowed,
        isPublished: plain.isPublished,
        questions: (plain.questions || []).map((question, index) => ({
            _id: question._id,
            question: question.question,
            options: question.options,
            points: question.points,
            order: index,
        })),
    };
};

/**
 * Create a new course
 * POST /api/courses
 */
export const createCourse = async (req, res) => {
    try {
        const payload = pickUpdatable(req.body);

        // The creator always owns the course. Courses are free: enrollment needs
        // no payment, so pricing is never taken from the request body.
        payload.instructor = req.user._id;
        payload.isFree = true;
        payload.price = 0;

        const course = await Course.create(payload);

        res.status(201).json({
            success: true,
            data: course,
        });
    } catch (error) {
        console.error('Create course error:', error.message);
        res.status(400).json({
            success: false,
            message: 'Failed to create course',
        });
    }
};

/**
 * Build the public course filter from an explicit allowlist of fields.
 * Previously the whole query string was parsed into a Mongo filter, which let
 * callers query arbitrary paths.
 */
const buildCourseFilter = (query = {}) => {
    const filter = {};
    const simpleFields = ['category', 'level', 'language', 'status', 'isFree'];

    for (const field of simpleFields) {
        if (query[field] !== undefined && query[field] !== '') {
            filter[field] = query[field];
        }
    }

    if (query.instructor && mongoose.Types.ObjectId.isValid(String(query.instructor))) {
        filter.instructor = query.instructor;
    }

    // Price range support: ?price[gte]=0
    if (query.price && typeof query.price === 'object') {
        const range = {};
        for (const op of ['gt', 'gte', 'lt', 'lte']) {
            if (query.price[op] !== undefined && !Number.isNaN(Number(query.price[op]))) {
                range[`$${op}`] = Number(query.price[op]);
            }
        }
        if (Object.keys(range).length) filter.price = range;
    }

    if (query.search) {
        filter.$text = { $search: String(query.search) };
    }

    return filter;
};

/**
 * Get all courses (Public)
 * GET /api/courses
 */
export const getCourses = async (req, res) => {
    try {
        const filter = buildCourseFilter(req.query);

        let query = Course.find(filter).populate('instructor', 'name avatar');

        if (req.query.select) {
            const fields = String(req.query.select).split(',').join(' ');
            query = query.select(fields);
        }

        if (req.query.sort) {
            query = query.sort(String(req.query.sort).split(',').join(' '));
        } else {
            query = query.sort('-createdAt');
        }

        // Pagination
        const page = parseInt(req.query.page, 10) || 1;
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const total = await Course.countDocuments(filter);

        query = query.skip(startIndex).limit(limit);

        const courses = await query;

        const pagination = {};

        if (endIndex < total) {
            pagination.next = { page: page + 1, limit };
        }

        if (startIndex > 0) {
            pagination.prev = { page: page - 1, limit };
        }

        res.status(200).json({
            success: true,
            count: courses.length,
            total,
            pagination,
            data: courses,
        });
    } catch (error) {
        console.error('Get courses error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to get courses',
        });
    }
};

/**
 * Get single course
 * GET /api/courses/:id
 */
export const getCourse = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        const course = await Course.findById(req.params.id)
            .populate('instructor', 'name avatar bio')
            .populate({ path: 'lessons', select: PUBLIC_LESSON_FIELDS, options: { sort: { order: 1 } } })
            .populate('quizzes');

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        const plain = course.toObject();
        plain.quizzes = (plain.quizzes || []).filter(Boolean).map(sanitizeQuizForPublic);
        plain.lessons = (plain.lessons || []).filter(Boolean);

        res.status(200).json({
            success: true,
            data: plain,
        });
    } catch (error) {
        console.error('Get course error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to get course',
        });
    }
};

/**
 * Courses the logged-in instructor owns. Admins see every course.
 * GET /api/courses/my-courses
 */
export const getInspectorCourses = async (req, res) => {
    try {
        const filter = req.user.role === 'admin' ? {} : { instructor: req.user._id };

        const courses = await Course.find(filter)
            .populate('instructor', 'name avatar')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: courses.length,
            data: courses,
        });
    } catch (error) {
        console.error('Get instructor courses error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to get courses',
        });
    }
};

/**
 * Update course (owner or admin — enforced by requireCourseOwner).
 * PUT /api/courses/:id
 */
export const updateCourse = async (req, res) => {
    try {
        const course = req.course;

        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        const update = pickUpdatable(req.body);

        if (update.status === 'published' && !course.publishedAt) {
            update.publishedAt = new Date();
        }

        Object.assign(course, update);
        await course.save();

        res.status(200).json({
            success: true,
            data: course,
        });
    } catch (error) {
        console.error('Update course error:', error.message);
        res.status(400).json({
            success: false,
            message: 'Failed to update course',
        });
    }
};

/**
 * Delete course (owner or admin — enforced by requireCourseOwner).
 * DELETE /api/courses/:id
 */
export const deleteCourse = async (req, res) => {
    try {
        const course = req.course;

        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        await course.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully',
        });
    } catch (error) {
        console.error('Delete course error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to delete course',
        });
    }
};

/**
 * Upload course thumbnail (owner or admin — enforced by requireCourseOwner).
 * POST /api/courses/:id/thumbnail
 */
export const uploadCourseThumbnail = async (req, res) => {
    try {
        const course = req.course;

        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload an image file',
            });
        }

        const result = await storageService.uploadImage(req.file.path, {
            folder: 'skillify/course-thumbnails',
        });

        course.thumbnail = result.url;
        await course.save();

        res.status(200).json({
            success: true,
            message: 'Thumbnail uploaded successfully',
            data: { thumbnail: result.url },
        });
    } catch (error) {
        console.error('Upload thumbnail error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to upload thumbnail',
        });
    }
};

/**
 * Enroll the logged-in student in a course.
 *
 * Courses are free, so enrollment is created directly once the student is
 * authenticated and the course exists. Duplicates are prevented twice: an
 * explicit lookup, and the unique `{ student, course }` index on the Enrollment
 * model (the real guard, which also covers concurrent requests).
 *
 * POST /api/courses/:id/enroll
 */
export const enrollCourse = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        const course = await Course.findById(req.params.id).select('_id title');

        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        if (req.user.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Only students can enroll in courses',
            });
        }

        const alreadyEnrolled = await Enrollment.exists({
            student: req.user._id,
            course: course._id,
        });

        if (alreadyEnrolled) {
            return res.status(400).json({
                success: false,
                message: 'You are already enrolled in this course',
            });
        }

        let enrollment;
        try {
            enrollment = await Enrollment.create({
                student: req.user._id,
                course: course._id,
            });
        } catch (error) {
            if (error?.code === 11000) {
                return res.status(400).json({
                    success: false,
                    message: 'You are already enrolled in this course',
                });
            }
            throw error;
        }

        // Mirror the enrollment on the user document (used by lesson access
        // checks and by "My Courses"), and keep the course counter accurate.
        await User.findByIdAndUpdate(req.user._id, {
            $addToSet: { enrolledCourses: course._id },
        });
        await Course.findByIdAndUpdate(course._id, { $inc: { enrollmentCount: 1 } });

        res.status(201).json({
            success: true,
            message: `Enrolled in ${course.title}`,
            data: enrollment,
        });
    } catch (error) {
        console.error('Enroll course error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to enroll in course',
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

        const enrolled = (user?.enrolledCourses || []).filter(Boolean);
        const courseIds = enrolled.map((course) => course._id);

        const progressList = await Progress.find({
            user: req.user._id,
            course: { $in: courseIds },
        });

        const coursesWithProgress = enrolled.map((course) => {
            const courseObj = course.toObject();
            const progress = progressList.find(
                (item) => item.course.toString() === course._id.toString()
            );

            return {
                ...courseObj,
                progress: progress ? progress.completionPercentage : 0,
                completedLessons: progress ? progress.completedLessons.length : 0,
            };
        });

        res.status(200).json({
            success: true,
            count: coursesWithProgress.length,
            data: coursesWithProgress,
        });
    } catch (error) {
        console.error('Get enrolled courses error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Failed to get enrolled courses',
        });
    }
};

export { ownsCourse };
