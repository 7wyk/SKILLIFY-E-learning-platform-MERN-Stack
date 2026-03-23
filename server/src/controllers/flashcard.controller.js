import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import Flashcard from '../models/Flashcard.js';
import { generateFlashcards } from '../services/aiAssistant.service.js';

/**
 * Generate AI flashcards from lesson content
 * POST /api/ai/flashcards/generate
 */
export const generateFlashcardsForLesson = async (req, res) => {
    try {
        const { lessonId } = req.body;
        const userId = req.user._id;

        if (!lessonId) {
            return res.status(400).json({ success: false, message: 'Lesson ID is required' });
        }

        // Fetch lesson and verify course ownership
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            return res.status(404).json({ success: false, message: 'Lesson not found' });
        }

        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        // Any instructor or admin can generate flashcards for any lesson
        if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Only instructors can generate flashcards',
            });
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
                message: 'This lesson has no description or content. Please add a description to the lesson before generating flashcards.',
            });
        }

        // Generate flashcards via AI
        const flashcards = await generateFlashcards(lessonContext);

        return res.status(200).json({
            success: true,
            data: {
                flashcards,
                lessonId: lesson._id,
                lessonTitle: lesson.title,
                count: flashcards.length,
            },
            message: 'Flashcards generated successfully. Review and save them.',
        });
    } catch (error) {
        console.error('Flashcard generation error:', error);

        if (error.code === 'AI_TIMEOUT') {
            return res.status(503).json({ success: false, message: 'AI service timed out. Please try again.' });
        }
        if (error.code === 'AI_AUTH_ERROR') {
            return res.status(500).json({ success: false, message: 'AI service configuration error.' });
        }
        if (error.code === 'AI_PARSE_ERROR') {
            return res.status(500).json({ success: false, message: 'Failed to parse AI flashcard response. Please try again.' });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to generate flashcards',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * Save generated flashcards to database
 * POST /api/ai/flashcards/save
 */
export const saveFlashcards = async (req, res) => {
    try {
        const { lessonId, flashcards } = req.body;
        const userId = req.user._id;

        if (!lessonId) {
            return res.status(400).json({ success: false, message: 'Lesson ID is required' });
        }
        if (!Array.isArray(flashcards) || flashcards.length === 0) {
            return res.status(400).json({ success: false, message: 'Flashcards array is required' });
        }

        // Verify lesson exists
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            return res.status(404).json({ success: false, message: 'Lesson not found' });
        }

        // Validate each flashcard
        for (let i = 0; i < flashcards.length; i++) {
            const card = flashcards[i];
            if (!card.question || !card.answer) {
                return res.status(400).json({
                    success: false,
                    message: `Flashcard ${i + 1} must have both question and answer`,
                });
            }
        }

        // Delete old flashcards for this lesson by this instructor (replace on save)
        await Flashcard.deleteMany({ lessonId, createdBy: userId });

        // Save new flashcards
        const savedFlashcards = await Flashcard.insertMany(
            flashcards.map((card) => ({
                lessonId,
                question: String(card.question).substring(0, 1000),
                answer: String(card.answer).substring(0, 2000),
                createdBy: userId,
            }))
        );

        return res.status(201).json({
            success: true,
            data: savedFlashcards,
            count: savedFlashcards.length,
            message: 'Flashcards saved successfully',
        });
    } catch (error) {
        console.error('Save flashcards error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to save flashcards',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

/**
 * Get saved flashcards for a lesson
 * GET /api/ai/flashcards/lesson/:lessonId
 */
export const getFlashcardsForLesson = async (req, res) => {
    try {
        const { lessonId } = req.params;

        const flashcards = await Flashcard.find({ lessonId })
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: flashcards.length,
            data: flashcards,
        });
    } catch (error) {
        console.error('Get flashcards error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch flashcards',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};

export default { generateFlashcardsForLesson, saveFlashcards, getFlashcardsForLesson };
