import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
    {
        // Basic Info
        title: {
            type: String,
            required: [true, 'Course title is required'],
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters'],
        },
        description: {
            type: String,
            required: [true, 'Course description is required'],
            maxlength: [2000, 'Description cannot exceed 2000 characters'],
        },
        shortDescription: {
            type: String,
            maxlength: [300, 'Short description cannot exceed 300 characters'],
        },

        // Instructor
        instructor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        // Course Content
        thumbnail: {
            type: String,
            default: 'https://via.placeholder.com/800x450?text=Course+Thumbnail',
        },
        category: {
            type: String,
            required: true,
            enum: [
                'Web Development',
                'Mobile Development',
                'Data Science',
                'Machine Learning',
                'Design',
                'Business',
                'Marketing',
                'Photography',
                'Music',
                'Other',
            ],
        },
        level: {
            type: String,
            enum: ['Beginner', 'Intermediate', 'Advanced'],
            default: 'Beginner',
        },
        language: {
            type: String,
            default: 'English',
        },

        // Courses are free and enrollment never charges. These fields are kept for
        // existing documents; they are not shown as a price anywhere in the UI.
        isFree: {
            type: Boolean,
            default: true,
        },
        price: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Lessons
        lessons: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Lesson',
            },
        ],

        // Quizzes
        quizzes: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Quiz',
            },
        ],


        // Course Stats
        enrollmentCount: {
            type: Number,
            default: 0,
        },
        rating: {
            average: {
                type: Number,
                default: 0,
                min: 0,
                max: 5,
            },
            count: {
                type: Number,
                default: 0,
            },
        },
        completionRate: {
            type: Number,
            default: 0,
        },

        // Course Duration
        totalDuration: {
            type: Number, // in minutes
            default: 0,
        },

        // Publishing
        status: {
            type: String,
            enum: ['draft', 'published', 'archived'],
            default: 'draft',
        },
        publishedAt: Date,

        // Requirements & Outcomes
        requirements: [String],
        learningOutcomes: [String],

        // SEO
        tags: [String],
        slug: {
            type: String,
            unique: true,
            sparse: true,
        },
    },
    {
        timestamps: true,
    }
);

// Generate slug from title
courseSchema.pre('save', function (next) {
    if (this.isModified('title') && !this.slug) {
        this.slug = this.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
    }
    next();
});

// Calculate total duration from lessons
courseSchema.methods.calculateTotalDuration = async function () {
    const Lesson = mongoose.model('Lesson');
    const lessons = await Lesson.find({ _id: { $in: this.lessons } });
    this.totalDuration = lessons.reduce((total, lesson) => total + (lesson.duration || 0), 0);
    return this.totalDuration;
};

// Text index used by keyword search in GET /api/courses
courseSchema.index({
    title: 'text',
    shortDescription: 'text',
    description: 'text',
    tags: 'text',
});

const Course = mongoose.model('Course', courseSchema);

export default Course;
