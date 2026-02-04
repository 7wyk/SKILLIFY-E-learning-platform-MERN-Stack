import Quiz from '../models/Quiz.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import {
    generateQuizQuestions,
    formatLessonContext,
    sanitizeQuestions
} from '../services/aiQuiz.service.js';

/**
 * Generate quiz from lesson using AI
 * POST /api/ai/quiz/generate
 */
export const generateQuizFromLesson = async (req, res) => {
    try {
        const { lessonId, numberOfQuestions = 5, difficulty = 'intermediate', autoSave = true } = req.body;
        const userId = req.user._id;

        // Validate input
        if (!lessonId) {
            return res.status(400).json({
                success: false,
                message: 'Lesson ID is required'
            });
        }

        // Fetch lesson
        const lesson = await Lesson.findById(lessonId).populate('course');
        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found'
            });
        }

        // Verify course exists
        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check authorization - instructor must own the course
        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to generate quizzes for this course'
            });
        }

        // Format lesson data for AI
        const lessonData = formatLessonContext(lesson);

        // Check if lesson has enough content
        if (!lessonData.title && !lessonData.description && !lessonData.content) {
            return res.status(400).json({
                success: false,
                message: 'Lesson must have title, description, or content to generate quiz'
            });
        }

        // Generate questions using AI
        let generatedQuestions;
        try {
            generatedQuestions = await generateQuizQuestions(lessonData, {
                numberOfQuestions,
                difficulty,
                maxRetries: 2,
                timeout: 30000
            });
        } catch (error) {
            console.error('AI generation error:', error);

            // Handle specific AI errors
            if (error.code === 'AI_TIMEOUT') {
                return res.status(503).json({
                    success: false,
                    message: 'AI service timeout. Please try again in a moment.'
                });
            }

            if (error.code === 'AI_QUOTA_EXCEEDED') {
                return res.status(429).json({
                    success: false,
                    message: 'AI quota exceeded. Please try again later.'
                });
            }

            if (error.code === 'AI_AUTH_ERROR') {
                return res.status(500).json({
                    success: false,
                    message: 'AI service configuration error. Please contact support.'
                });
            }

            // Generic error
            return res.status(500).json({
                success: false,
                message: 'Failed to generate quiz questions',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }

        // Sanitize questions (XSS protection)
        const sanitizedQuestions = sanitizeQuestions(generatedQuestions);

        // Save to database if autoSave is true
        let savedQuiz = null;
        if (autoSave) {
            const quizTitle = `AI Quiz: ${lesson.title}`;
            const quizDescription = `Auto-generated quiz for "${lesson.title}" (${difficulty} level)`;

            // Create prompt record for reference
            const aiPrompt = `Generated ${numberOfQuestions} ${difficulty} questions for lesson: ${lesson.title}`;

            savedQuiz = await Quiz.create({
                title: quizTitle,
                description: quizDescription,
                course: course._id,
                lesson: lesson._id,
                questions: sanitizedQuestions,
                passingScore: 70,
                timeLimit: numberOfQuestions * 2, // 2 minutes per question
                attemptsAllowed: 3,
                shuffleQuestions: true,
                showCorrectAnswers: true,
                isAIGenerated: true,
                aiPrompt: aiPrompt,
                generatedAt: new Date(),
                isPublished: false // Instructor must review before publishing
            });

            // Add quiz to course
            course.quizzes.push(savedQuiz._id);
            await course.save();
        }

        // Return response
        res.status(201).json({
            success: true,
            data: {
                quizId: savedQuiz?._id,
                title: savedQuiz?.title || `AI Quiz: ${lesson.title}`,
                questions: sanitizedQuestions,
                metadata: {
                    lessonId: lesson._id,
                    lessonTitle: lesson.title,
                    courseId: course._id,
                    courseTitle: course.title,
                    difficulty,
                    numberOfQuestions: sanitizedQuestions.length,
                    generatedAt: new Date(),
                    isAIGenerated: true,
                    autoSaved: autoSave,
                    isPublished: false
                }
            },
            message: autoSave
                ? 'Quiz generated and saved successfully. Please review before publishing.'
                : 'Quiz generated successfully. Use the questions to create a quiz manually.'
        });

    } catch (error) {
        console.error('Generate quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate quiz',
            error: error.message
        });
    }
};

/**
 * Get all AI-generated quizzes for a lesson
 * GET /api/ai/quiz/lesson/:lessonId
 */
export const getAIQuizzesForLesson = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const userId = req.user._id;

        // Fetch lesson
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Lesson not found'
            });
        }

        // Verify course ownership
        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view quizzes for this lesson'
            });
        }

        // Find all AI-generated quizzes for this lesson
        const quizzes = await Quiz.find({
            lesson: lessonId,
            isAIGenerated: true
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: quizzes.length,
            data: quizzes
        });

    } catch (error) {
        console.error('Get AI quizzes error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch AI quizzes',
            error: error.message
        });
    }
};

/**
 * Regenerate an existing AI quiz
 * POST /api/ai/quiz/:quizId/regenerate
 */
export const regenerateQuiz = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { numberOfQuestions, difficulty } = req.body;
        const userId = req.user._id;

        // Find quiz
        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: 'Quiz not found'
            });
        }

        // Verify it's an AI-generated quiz
        if (!quiz.isAIGenerated) {
            return res.status(400).json({
                success: false,
                message: 'Can only regenerate AI-generated quizzes'
            });
        }

        // Verify course ownership
        const course = await Course.findById(quiz.course);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to regenerate this quiz'
            });
        }

        // Fetch lesson
        const lesson = await Lesson.findById(quiz.lesson);
        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: 'Associated lesson not found'
            });
        }

        // Format lesson data
        const lessonData = formatLessonContext(lesson);

        // Generate new questions
        let generatedQuestions;
        try {
            generatedQuestions = await generateQuizQuestions(lessonData, {
                numberOfQuestions: numberOfQuestions || quiz.questions.length,
                difficulty: difficulty || 'intermediate',
                maxRetries: 2,
                timeout: 30000
            });
        } catch (error) {
            console.error('AI regeneration error:', error);
            return res.status(500).json({
                success: false,
                message: 'Failed to regenerate quiz questions',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }

        // Sanitize questions
        const sanitizedQuestions = sanitizeQuestions(generatedQuestions);

        // Update quiz
        quiz.questions = sanitizedQuestions;
        quiz.generatedAt = new Date();
        quiz.aiPrompt = `Regenerated ${sanitizedQuestions.length} ${difficulty || 'intermediate'} questions`;
        quiz.isPublished = false; // Require review again

        if (numberOfQuestions) {
            quiz.timeLimit = numberOfQuestions * 2;
        }

        await quiz.save();

        res.status(200).json({
            success: true,
            data: quiz,
            message: 'Quiz regenerated successfully. Please review before publishing.'
        });

    } catch (error) {
        console.error('Regenerate quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to regenerate quiz',
            error: error.message
        });
    }
};

/**
 * Delete an AI-generated quiz
 * DELETE /api/ai/quiz/:quizId
 */
export const deleteAIQuiz = async (req, res) => {
    try {
        const { quizId } = req.params;
        const userId = req.user._id;

        // Find quiz
        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: 'Quiz not found'
            });
        }

        // Verify it's an AI-generated quiz
        if (!quiz.isAIGenerated) {
            return res.status(400).json({
                success: false,
                message: 'Can only delete AI-generated quizzes through this endpoint'
            });
        }

        // Verify course ownership
        const course = await Course.findById(quiz.course);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this quiz'
            });
        }

        // Remove from course
        course.quizzes = course.quizzes.filter(qId => qId.toString() !== quiz._id.toString());
        await course.save();

        // Delete quiz
        await quiz.deleteOne();

        res.status(200).json({
            success: true,
            message: 'AI-generated quiz deleted successfully'
        });

    } catch (error) {
        console.error('Delete AI quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete quiz',
            error: error.message
        });
    }
};

/**
 * Get AI quiz generation statistics for instructor
 * GET /api/ai/quiz/stats
 */
export const getAIQuizStats = async (req, res) => {
    try {
        const userId = req.user._id;

        // Get instructor's courses
        const courses = await Course.find({ instructor: userId });
        const courseIds = courses.map(c => c._id);

        // Count AI-generated quizzes
        const totalAIQuizzes = await Quiz.countDocuments({
            course: { $in: courseIds },
            isAIGenerated: true
        });

        const publishedAIQuizzes = await Quiz.countDocuments({
            course: { $in: courseIds },
            isAIGenerated: true,
            isPublished: true
        });

        const unpublishedAIQuizzes = totalAIQuizzes - publishedAIQuizzes;

        // Get recent AI quizzes
        const recentQuizzes = await Quiz.find({
            course: { $in: courseIds },
            isAIGenerated: true
        })
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('course', 'title')
            .populate('lesson', 'title');

        res.status(200).json({
            success: true,
            data: {
                totalAIQuizzes,
                publishedAIQuizzes,
                unpublishedAIQuizzes,
                recentQuizzes: recentQuizzes.map(q => ({
                    _id: q._id,
                    title: q.title,
                    course: q.course?.title,
                    lesson: q.lesson?.title,
                    questionsCount: q.questions.length,
                    isPublished: q.isPublished,
                    generatedAt: q.generatedAt,
                    createdAt: q.createdAt
                }))
            }
        });

    } catch (error) {
        console.error('Get AI quiz stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch AI quiz statistics',
            error: error.message
        });
    }
};

export default {
    generateQuizFromLesson,
    getAIQuizzesForLesson,
    regenerateQuiz,
    deleteAIQuiz,
    getAIQuizStats
};
