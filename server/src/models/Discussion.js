import mongoose from 'mongoose';

const discussionSchema = new mongoose.Schema(
    {
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course',
            required: true,
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        parentMessage: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Discussion',
            default: null,
        },
        content: {
            type: String,
            required: [true, 'Message content is required'],
            maxlength: [2000, 'Message cannot exceed 2000 characters'],
        },
        isEdited: {
            type: Boolean,
            default: false,
        },
        editedAt: Date,
        likes: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
        ],
        isPinned: {
            type: Boolean,
            default: false,
        },
        isResolved: {
            type: Boolean,
            default: false,
        },
        attachments: [
            {
                url: String,
                type: {
                    type: String,
                    enum: ['image', 'file'],
                },
                filename: String,
            },
        ],
    },
    {
        timestamps: true,
    }
);

// Indexes
discussionSchema.index({ course: 1, createdAt: -1 });
discussionSchema.index({ parentMessage: 1 });
discussionSchema.index({ author: 1 });

const Discussion = mongoose.model('Discussion', discussionSchema);

export default Discussion;
