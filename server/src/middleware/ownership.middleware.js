import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import Announcement from '../models/Announcement.js';

/**
 * Centralised resource-ownership authorization.
 *
 * Role checks alone are not enough: an instructor may hold the `instructor`
 * role and still have no business editing another instructor's course.
 * These helpers verify ownership through the MongoDB relationships
 * (Course.instructor -> User._id) and let admins bypass the check.
 *
 * Rules used consistently across the API:
 *   - unauthenticated                  -> handled earlier by `protect` (401)
 *   - resource does not exist/bad id   -> 404
 *   - exists but belongs to someone else -> 403
 */

const isValidObjectId = (id) => Boolean(id) && mongoose.Types.ObjectId.isValid(String(id));

/** True when `user` may manage `course` (admin bypass included). */
export const ownsCourse = (course, user) => {
    if (!course || !user) return false;
    if (user.role === 'admin') return true;

    const ownerId = course.instructor?._id ?? course.instructor;
    if (!ownerId) return false;

    return ownerId.toString() === user._id.toString();
};

const deny = (res, message = 'You do not have permission to modify this resource') =>
    res.status(403).json({ success: false, message });

const notFound = (res, message) => res.status(404).json({ success: false, message });

/**
 * Middleware factory: resolve a course from a route param (or body) and require
 * that the caller owns it. Attaches the loaded document as `req.course` so the
 * controller does not have to look it up again (and cannot accidentally skip the
 * check by re-querying).
 *
 * @param {string} param  Route param name holding the course id (default 'id')
 * @param {object} options
 * @param {string} options.bodyField  Body field to fall back to (e.g. 'courseId')
 */
export const requireCourseOwner = (param = 'id', { bodyField = 'courseId' } = {}) => {
    return async (req, res, next) => {
        try {
            const courseId = req.params?.[param] || req.body?.[bodyField] || req.body?.course;

            if (!isValidObjectId(courseId)) {
                return notFound(res, 'Course not found');
            }

            const course = await Course.findById(courseId);

            if (!course) {
                return notFound(res, 'Course not found');
            }

            if (!ownsCourse(course, req.user)) {
                return deny(res, 'You can only manage your own courses');
            }

            req.course = course;
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware factory: resolve a lesson and require ownership of its parent course.
 * Attaches `req.lesson` and `req.course`.
 *
 * @param {string} param Route param name holding the lesson id (default 'id')
 */
export const requireLessonOwner = (param = 'id') => {
    return async (req, res, next) => {
        try {
            const lessonId = req.params?.[param] || req.params?.lessonId;

            if (!isValidObjectId(lessonId)) {
                return notFound(res, 'Lesson not found');
            }

            const lesson = await Lesson.findById(lessonId);

            if (!lesson) {
                return notFound(res, 'Lesson not found');
            }

            const course = await Course.findById(lesson.course);

            if (!course) {
                return notFound(res, 'Course not found');
            }

            if (!ownsCourse(course, req.user)) {
                return deny(res, 'You can only manage lessons in your own courses');
            }

            req.lesson = lesson;
            req.course = course;
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware factory: resolve a quiz and require ownership of its parent course.
 * Attaches `req.quiz` and `req.course`.
 *
 * @param {string} param Route param name holding the quiz id (default 'id')
 */
export const requireQuizOwner = (param = 'id') => {
    return async (req, res, next) => {
        try {
            const quizId = req.params?.[param];

            if (!isValidObjectId(quizId)) {
                return notFound(res, 'Quiz not found');
            }

            const quiz = await Quiz.findById(quizId);

            if (!quiz) {
                return notFound(res, 'Quiz not found');
            }

            const course = await Course.findById(quiz.course);

            if (!course) {
                return notFound(res, 'Course not found');
            }

            if (!ownsCourse(course, req.user)) {
                return deny(res, 'You can only manage quizzes in your own courses');
            }

            req.quiz = quiz;
            req.course = course;
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Middleware factory: resolve an announcement and require that the caller is the
 * instructor who created it (or an admin).
 */
export const requireAnnouncementOwner = (param = 'id') => {
    return async (req, res, next) => {
        try {
            const announcementId = req.params?.[param];

            if (!isValidObjectId(announcementId)) {
                return notFound(res, 'Announcement not found');
            }

            const announcement = await Announcement.findById(announcementId);

            if (!announcement) {
                return notFound(res, 'Announcement not found');
            }

            const isOwner = announcement.instructor?.toString() === req.user._id.toString();

            if (req.user.role !== 'admin' && !isOwner) {
                return deny(res, 'You can only manage your own announcements');
            }

            req.announcement = announcement;
            next();
        } catch (error) {
            next(error);
        }
    };
};

export default {
    ownsCourse,
    requireCourseOwner,
    requireLessonOwner,
    requireQuizOwner,
    requireAnnouncementOwner,
};
