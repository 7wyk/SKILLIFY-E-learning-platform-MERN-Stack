import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },
        completedLessons: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Lesson',
            },
        ],
        quizScores: [
            {
                quiz: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Quiz',
                },
                score: Number,
                totalPoints: Number,
                percentage: Number,
                passed: Boolean,
                attempts: {
                    type: Number,
                    default: 1,
                },
                completedAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
        completionPercentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },
        lastAccessed: {
            type: Date,
            default: Date.now,
        },
        isCompleted: {
            type: Boolean,
            default: false,
        },
        completedAt: Date,
    },
    {
        timestamps: true,
    }
);

// Compound index to ensure one progress record per user per course
progressSchema.index({ user: 1, course: 1 }, { unique: true });

const Progress = mongoose.model('Progress', progressSchema);

export default Progress;
