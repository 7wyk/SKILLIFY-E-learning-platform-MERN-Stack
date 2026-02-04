import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
    {
        // Basic Info
        title: {
            type: String,
            required: [true, 'Lesson title is required'],
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters'],
        },
        description: {
            type: String,
            maxlength: [5000, 'Description cannot exceed 5000 characters'],
        },

        // Course Reference
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },

        // Video Content
        videoUrl: {
            type: String,
            required: [true, 'Video URL is required'],
        },
        videoPublicId: String, // Cloudinary public ID
        thumbnail: String,
        duration: {
            type: Number, // in seconds
            required: true,
        },

        // Lesson Order
        order: {
            type: Number,
            required: true,
        },

        // Resources
        resources: [
            {
                title: String,
                url: String,
                type: {
                    type: String,
                    enum: ['pdf', 'link', 'file'],
                },
            },
        ],

        // Content
        content: {
            type: String, // Rich text content or notes
        },

        // Access Control
        isFree: {
            type: Boolean,
            default: false, // Preview lesson
        },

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

// Index for efficient querying
lessonSchema.index({ course: 1, order: 1 });

const Lesson = mongoose.model('Lesson', lessonSchema);

export default Lesson;
