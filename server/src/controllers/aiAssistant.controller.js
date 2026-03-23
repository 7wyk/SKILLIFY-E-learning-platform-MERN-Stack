import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import { askLessonAssistant } from '../services/aiAssistant.service.js';

/**
 * Ask AI a question about a lesson
 * POST /api/ai-assistant/ask
 */
export const askQuestion = async (req, res) => {
    try {
        const { lessonId, question } = req.body;
        const userId = req.user._id;
        const userRole = req.user.role;

        // Validate input
        if (!lessonId) {
            return res.status(400).json({ success: false, message: 'Lesson ID is required' });
        }
        if (!question || typeof question !== 'string' || question.trim().length === 0) {
            return res.status(400).json({ success: false, message: 'Question is required' });
        }
        if (question.trim().length > 500) {
            return res.status(400).json({ success: false, message: 'Question cannot exceed 500 characters' });
        }

        // Fetch lesson
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            return res.status(404).json({ success: false, message: 'Lesson not found' });
        }

        // Authorization: admin/instructor can always ask; students must be enrolled
        if (userRole === 'student') {
            const enrollment = await Enrollment.findOne({
                student: userId,
                course: lesson.course,
                status: 'active',
            });
            if (!enrollment) {
                return res.status(403).json({
                    success: false,
                    message: 'You must be enrolled in this course to use the AI assistant',
                });
            }
        }

        // Build lesson context
        const lessonContext = [
            lesson.title ? `Title: ${lesson.title}` : '',
            lesson.description ? `Description: ${lesson.description}` : '',
            lesson.content ? `Content: ${lesson.content}` : '',
        ]
            .filter(Boolean)
            .join('\n\n');

        if (!lessonContext.trim()) {
            return res.status(400).json({
                success: false,
                message: 'This lesson does not have enough content for the AI assistant',
            });
        }

        // Get AI answer
        const answer = await askLessonAssistant(lessonContext, question.trim());

        return res.status(200).json({
            success: true,
            data: { answer },
        });
    } catch (error) {
        console.error('AI assistant error:', error);

        if (error.code === 'AI_TIMEOUT') {
            return res.status(503).json({ success: false, message: 'AI service timed out. Please try again.' });
        }
        if (error.code === 'AI_AUTH_ERROR') {
            return res.status(500).json({ success: false, message: 'AI service configuration error. Please contact support.' });
        }
        if (error.code === 'AI_RATE_LIMITED') {
            return res.status(429).json({ success: false, message: 'AI service rate limit reached. Please try again shortly.' });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to get AI response',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

export default { askQuestion };
