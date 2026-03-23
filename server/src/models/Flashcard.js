import mongoose from 'mongoose';

const flashcardSchema = new mongoose.Schema(
    {
        lessonId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Lesson',
            required: [true, 'Lesson ID is required'],
            index: true,
        },
        question: {
            type: String,
            required: [true, 'Question is required'],
            trim: true,
            maxlength: [1000, 'Question cannot exceed 1000 characters'],
        },
        answer: {
            type: String,
            required: [true, 'Answer is required'],
            trim: true,
            maxlength: [2000, 'Answer cannot exceed 2000 characters'],
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Compound index for efficient lookup of flashcards per lesson
flashcardSchema.index({ lessonId: 1, createdAt: -1 });

const Flashcard = mongoose.model('Flashcard', flashcardSchema);

export default Flashcard;
