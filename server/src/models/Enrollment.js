import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema(
    {
        // References
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },

        // Enrollment Details
        enrolledAt: {
            type: Date,
            default: Date.now,
        },
        status: {
            type: String,
            enum: ['active', 'completed', 'dropped'],
            default: 'active',
        },

        // Progress Tracking
        progress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },
        completedLessons: [
            {
                lesson: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Lesson',
                },
                completedAt: {
                    type: Date,
                    default: Date.now,
                },
                watchTime: Number, // in seconds
            },
        ],

        // Quiz Results
        quizResults: [
            {
                quiz: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Quiz',
                },
                score: Number,
                totalPoints: Number,
                percentage: Number,
                passed: Boolean,
                attemptNumber: Number,
                answers: [
                    {
                        questionIndex: Number,
                        selectedAnswer: Number,
                        isCorrect: Boolean,
                    },
                ],
                completedAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],

        // Learning Streak
        lastAccessedAt: Date,
        totalTimeSpent: {
            type: Number, // in minutes
            default: 0,
        },

        // Completion
        completedAt: Date,
        certificateIssued: {
            type: Boolean,
            default: false,
        },
        certificateUrl: String,

        // Payment Reference
        payment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Payment',
        },
    },
    {
        timestamps: true,
    }
);

// Compound index for unique enrollment
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

// Calculate progress percentage
enrollmentSchema.methods.calculateProgress = async function () {
    const Course = mongoose.model('Course');
    const course = await Course.findById(this.course).populate('lessons');

    if (!course || course.lessons.length === 0) {
        this.progress = 0;
        return 0;
    }

    const completedCount = this.completedLessons.length;
    const totalLessons = course.lessons.length;
    this.progress = Math.round((completedCount / totalLessons) * 100);

    return this.progress;
};

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

export default Enrollment;
