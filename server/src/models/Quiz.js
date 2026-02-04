import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema(
    {
        // Basic Info
        title: {
            type: String,
            required: [true, 'Quiz title is required'],
            trim: true,
        },
        description: String,

        // Course/Lesson Reference
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },
        lesson: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Lesson',
        },

        // Questions
        questions: [
            {
                question: {
                    type: String,
                    required: true,
                },
                options: [
                    {
                        type: String,
                        required: true,
                    },
                ],
                correctAnswer: {
                    type: Number, // Index of correct option (0-3)
                    required: true,
                },
                explanation: String,
                points: {
                    type: Number,
                    default: 1,
                },
            },
        ],

        // Quiz Settings
        passingScore: {
            type: Number,
            default: 70, // Percentage
            min: 0,
            max: 100,
        },
        timeLimit: {
            type: Number, // in minutes
            default: 30,
        },
        attemptsAllowed: {
            type: Number,
            default: 3,
        },
        shuffleQuestions: {
            type: Boolean,
            default: true,
        },
        showCorrectAnswers: {
            type: Boolean,
            default: true,
        },

        // AI Generation Metadata
        isAIGenerated: {
            type: Boolean,
            default: false,
        },
        aiPrompt: String,
        generatedAt: Date,

        // Status
        isPublished: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// Calculate total points
quizSchema.virtual('totalPoints').get(function () {
    return this.questions.reduce((total, q) => total + (q.points || 1), 0);
});

const Quiz = mongoose.model('Quiz', quizSchema);

export default Quiz;
