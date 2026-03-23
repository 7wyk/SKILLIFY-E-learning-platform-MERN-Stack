import Progress from '../models/Progress.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';

/**
 * Get progress for a specific course
 * GET /api/progress/:courseId
 */
export const getProgress = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user._id;

        let progress = await Progress.findOne({ user: userId, course: courseId })
            .populate({
                path: 'completedLessons',
                select: '_id title duration',
            })
            .populate({
                path: 'quizScores.quiz',
                select: '_id title passingScore',
            });

        if (!progress) {
            // Return empty progress structure if not found (or create it lazily)
            return res.status(200).json({
                success: true,
                data: {
                    completedLessons: [],
                    quizScores: [],
                    completionPercentage: 0,
                    isCompleted: false,
                },
            });
        }

        res.status(200).json({
            success: true,
            data: progress,
        });
    } catch (error) {
        console.error('Get progress error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get progress',
            error: error.message,
        });
    }
};

/**
 * Mark a lesson as completed
 * POST /api/progress/:courseId/lessons/:lessonId/complete
 */
export const updateLessonProgress = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const userId = req.user._id;

        // Ensure course and lesson exist
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        // Find or create progress record
        let progress = await Progress.findOne({ user: userId, course: courseId });
        if (!progress) {
            progress = new Progress({
                user: userId,
                course: courseId,
                completedLessons: [],
                quizScores: [],
            });
        }

        // Reject lessons that do not belong to this course
        if (!course.lessons.some((id) => id.toString() === lessonId.toString())) {
            return res.status(400).json({
                success: false,
                message: 'Lesson does not belong to this course',
            });
        }

        // Add lesson if not already completed
        // completedLessons stores ObjectIds, so compare as strings
        const alreadyCompleted = progress.completedLessons.some(
            (id) => id.toString() === lessonId.toString()
        );
        if (!alreadyCompleted) {
            progress.completedLessons.push(lessonId);
        }

        // Update timestamps
        progress.lastAccessed = Date.now();

        // Calculate completion percentage
        // Need to know total items (lessons + quizzes) or just lessons?
        // Let's stick to lessons for percentage for now to match Course model logic if any.
        // Or get all lessons from course.
        const totalLessons = course.lessons.length;
        const totalQuizzes = course.quizzes.length;
        const totalItems = totalLessons + totalQuizzes;

        const completedItems = progress.completedLessons.length + progress.quizScores.filter(q => q.passed).length;

        // Avoid division by zero
        if (totalItems > 0) {
            progress.completionPercentage = Math.round((completedItems / totalItems) * 100);
        } else {
            progress.completionPercentage = 100;
        }

        if (progress.completionPercentage === 100 && !progress.isCompleted) {
            progress.isCompleted = true;
            progress.completedAt = Date.now();
        }

        await progress.save();

        res.status(200).json({
            success: true,
            message: 'Lesson marked as completed',
            data: progress,
        });
    } catch (error) {
        console.error('Update lesson progress error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update progress',
            error: error.message,
        });
    }
};
