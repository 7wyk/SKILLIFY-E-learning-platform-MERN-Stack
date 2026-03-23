import Quiz from '../models/Quiz.js';
import Course from '../models/Course.js';
import Progress from '../models/Progress.js';
import Lesson from '../models/Lesson.js';
import { generateQuizQuestions } from '../services/aiAssistant.service.js';
import Enrollment from '../models/Enrollment.js';

/**
 * Fields an instructor may set on a quiz. `course` is excluded so a quiz cannot
 * be moved into a course the caller does not own.
 */
const QUIZ_UPDATABLE_FIELDS = [
    'title',
    'description',
    'lesson',
    'questions',
    'passingScore',
    'timeLimit',
    'attemptsAllowed',
    'shuffleQuestions',
    'showCorrectAnswers',
    'isPublished',
    'isAIGenerated',
    'aiPrompt',
];

const pickUpdatable = (body = {}) => {
    const update = {};
    for (const field of QUIZ_UPDATABLE_FIELDS) {
        if (body[field] !== undefined) update[field] = body[field];
    }
    return update;
};

/**
 * Generate AI quiz questions from a topic
 * POST /api/quizzes/generate-ai
 */
export const generateAIQuizQuestions = async (req, res) => {
    try {
        const { topic, count = 5 } = req.body;
        if (!topic || !topic.trim()) {
            return res.status(400).json({ success: false, message: 'Topic is required' });
        }
        const validCount = Math.min(Math.max(parseInt(count) || 5, 1), 15);
        const questions = await generateQuizQuestions(topic.trim(), validCount);
        return res.status(200).json({
            success: true,
            data: questions,
            count: questions.length,
        });
    } catch (error) {
        console.error('AI quiz generation error:', error);
        if (error.code === 'AI_AUTH_ERROR') {
            return res.status(500).json({ success: false, message: 'AI service configuration error.' });
        }
        if (error.code === 'AI_PARSE_ERROR') {
            return res.status(500).json({ success: false, message: 'AI returned an unexpected format. Please try again.' });
        }
        if (error.code === 'AI_TIMEOUT') {
            return res.status(503).json({ success: false, message: 'AI timed out. Please try again.' });
        }
        return res.status(500).json({ success: false, message: 'Failed to generate quiz questions', error: error.message });
    }
};


/**
 * Create a new quiz
 * POST /api/quizzes
 */
export const createQuiz = async (req, res) => {
    try {
        // Course ownership is enforced by `requireCourseOwner` in the route.
        const course = req.course;

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found',
            });
        }

        // Create quiz — only allow quiz fields through (no course/ownership fields)
        const quiz = await Quiz.create({
            ...pickUpdatable(req.body),
            course: course._id,
        });

        // Add quiz to course
        course.quizzes.push(quiz._id);
        await course.save();

        res.status(201).json({
            success: true,
            data: quiz,
        });
    } catch (error) {
        console.error('Create quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create quiz',
            error: error.message,
        });
    }
};

/**
 * Get single quiz
 * GET /api/quizzes/:id
 */
export const getQuiz = async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id).populate('course', 'title instructor');

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: 'Quiz not found',
            });
        }

        // If user is student, hide correct answers
        if (req.user.role === 'student') {
            // A student may only load a quiz from a course they are enrolled in.
            const courseId = quiz.course?._id || quiz.course;
            const isEnrolled =
                (req.user.enrolledCourses || []).some(
                    (id) => id.toString() === courseId?.toString()
                ) ||
                Boolean(await Enrollment.exists({ student: req.user._id, course: courseId, status: 'active' }));

            if (!isEnrolled) {
                return res.status(403).json({
                    success: false,
                    message: 'You must be enrolled in this course to take this quiz',
                });
            }

            const quizForStudent = quiz.toObject();

            // Allow checking answers if showCorrectAnswers is true AND (maybe logic for after submission?)
            // For taking the quiz, we stripped answers.
            // If the frontend needs to show answers after submission, that's handled by submitQuiz response.
            // But if the student is just fetching the quiz to take it:

            quizForStudent.questions.forEach(q => {
                delete q.correctAnswer;
                delete q.explanation;
            });

            return res.status(200).json({
                success: true,
                data: quizForStudent,
            });
        }

        // Instructor/Admin sees full quiz
        res.status(200).json({
            success: true,
            data: quiz,
        });
    } catch (error) {
        console.error('Get quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get quiz',
            error: error.message,
        });
    }
};

/**
 * Update quiz
 * PUT /api/quizzes/:id
 */
export const updateQuiz = async (req, res) => {
    try {
        // Ownership is enforced by `requireQuizOwner` in the route.
        const quiz = req.quiz;

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: 'Quiz not found',
            });
        }

        Object.assign(quiz, pickUpdatable(req.body));
        await quiz.save();

        res.status(200).json({
            success: true,
            data: quiz,
        });
    } catch (error) {
        console.error('Update quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update quiz',
            error: error.message,
        });
    }
};

/**
 * Delete quiz
 * DELETE /api/quizzes/:id
 */
export const deleteQuiz = async (req, res) => {
    try {
        // Ownership is enforced by `requireQuizOwner` in the route.
        const quiz = req.quiz;
        const course = req.course;

        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: 'Quiz not found',
            });
        }

        // Remove from course
        if (course) {
            course.quizzes = course.quizzes.filter(qId => qId.toString() !== quiz._id.toString());
            await course.save();
        }

        await quiz.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Quiz deleted successfully',
        });
    } catch (error) {
        console.error('Delete quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete quiz',
            error: error.message,
        });
    }
};

/**
 * Submit quiz and grade it
 * POST /api/quizzes/:id/submit
 */
export const submitQuiz = async (req, res) => {
    try {
        const { answers } = req.body; // Array of { questionId, selectedOptionIndex }
        const userId = req.user._id;

        // Note: Our Quiz model question subdocs have _id by default in Mongoose.
        // We assume 'answers' is an array of indices corresponding to the 'questions' array order,
        // OR an object mapping questionIndex -> selectedOptionIndex.
        // Let's assume an array of selected indices matching the questions array for simplicity,
        // or better: object { [questionId or index]: selectedOptionIndex }

        // Simpler for this MVP: Array of selected option indices. 
        // answers[0] is answer for questions[0].

        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) {
            return res.status(404).json({
                success: false,
                message: 'Quiz not found',
            });
        }

        if (!Array.isArray(answers)) {
            return res.status(400).json({
                success: false,
                message: 'Answers must be an array of selected option indices',
            });
        }

        let score = 0;
        let totalPoints = 0;
        const results = [];

        quiz.questions.forEach((question, index) => {
            const selectedAnswer = answers[index]; // Index of option selected by user
            const isCorrect = selectedAnswer === question.correctAnswer;

            if (isCorrect) {
                score += (question.points || 1);
            }

            totalPoints += (question.points || 1);

            results.push({
                question: question.question,
                selectedAnswer,
                correctAnswer: question.correctAnswer,
                isCorrect,
                explanation: question.explanation
            });
        });

        const percentage = totalPoints > 0 ? (score / totalPoints) * 100 : 0;
        const passed = percentage >= quiz.passingScore;

        // --- Update Progress ---
        const course = await Course.findById(quiz.course); // Assuming quiz has courseId
        if (course) {
            let progress = await Progress.findOne({ user: userId, course: course._id });
            if (!progress) {
                progress = new Progress({
                    user: userId,
                    course: course._id,
                    completedLessons: [],
                    quizScores: [],
                });
            }

            // Check if quiz already taken, update if higher score or just push new attempt
            // For now, let's update if exists or push
            const existingScoreIndex = progress.quizScores.findIndex(qs => qs.quiz.toString() === quiz._id.toString());

            const scoreData = {
                quiz: quiz._id,
                score,
                totalPoints,
                percentage,
                passed,
                attempts: existingScoreIndex > -1 ? progress.quizScores[existingScoreIndex].attempts + 1 : 1,
                completedAt: Date.now()
            };

            if (existingScoreIndex > -1) {
                // Update if new score is higher or just update latest?
                // Usually keep highest score for grading, but maybe latest for record.
                // Let's keep highest score but update attempts and last completed
                if (score > progress.quizScores[existingScoreIndex].score) {
                    progress.quizScores[existingScoreIndex] = scoreData;
                } else {
                    progress.quizScores[existingScoreIndex].attempts += 1;
                    progress.quizScores[existingScoreIndex].completedAt = Date.now();
                    // If they passed now but failed before (unlikely if score is lower, but possible if equal items different weight? No.)
                    // Just keep highest score logic.
                }
            } else {
                progress.quizScores.push(scoreData);
            }

            // Recalculate completion
            // Note: This logic duplicates what's in progress controller. Ideally shared helper.
            const totalLessons = course.lessons.length;
            const totalQuizzes = course.quizzes.length;
            const totalItems = totalLessons + totalQuizzes;
            const completedItems = progress.completedLessons.length + progress.quizScores.filter(q => q.passed).length;

            if (totalItems > 0) {
                progress.completionPercentage = Math.round((completedItems / totalItems) * 100);
            }

            if (progress.completionPercentage === 100 && !progress.isCompleted) {
                progress.isCompleted = true;
                progress.completedAt = Date.now();
            }

            progress.lastAccessed = Date.now();
            await progress.save();
        }
        // -----------------------

        res.status(200).json({
            success: true,
            data: {
                score,
                totalPoints,
                percentage,
                passed,
                results: quiz.showCorrectAnswers ? results : null,
            },
        });
    } catch (error) {
        console.error('Submit quiz error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit quiz',
            error: error.message,
        });
    }
};
