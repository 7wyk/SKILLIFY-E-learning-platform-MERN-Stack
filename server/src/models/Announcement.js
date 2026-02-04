import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
    {
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },
        instructor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        title: {
            type: String,
            required: [true, 'Announcement title is required'],
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters'],
        },
        content: {
            type: String,
            required: [true, 'Announcement content is required'],
            maxlength: [5000, 'Content cannot exceed 5000 characters'],
        },
        priority: {
            type: String,
            enum: ['normal', 'important', 'urgent'],
            default: 'normal',
        },
        isPublished: {
            type: Boolean,
            default: true,
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
        ],
    },
    {
        timestamps: true,
    }
);

// Indexes for efficient querying
announcementSchema.index({ course: 1, createdAt: -1 });
announcementSchema.index({ instructor: 1 });

const Announcement = mongoose.model('Announcement', announcementSchema);

export default Announcement;
