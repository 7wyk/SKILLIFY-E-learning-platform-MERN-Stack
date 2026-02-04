import Joi from 'joi';

/**
 * Validation middleware factory
 * @param {Object} schema - Joi validation schema
 * @param {String} property - Property to validate (body, params, query)
 */
export const validate = (schema, property = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[property], {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errors = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message,
            }));

            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors,
            });
        }

        // Replace request property with validated value
        req[property] = value;
        next();
    };
};

// Common validation schemas
export const schemas = {
    // User registration
    register: Joi.object({
        name: Joi.string().trim().min(2).max(100).required(),
        email: Joi.string().email().lowercase().required(),
        password: Joi.string().min(8).max(128).required(),
        role: Joi.string().valid('student', 'instructor').default('student'),
    }),

    // User login
    login: Joi.object({
        email: Joi.string().email().lowercase().required(),
        password: Joi.string().required(),
    }),

    // Email verification
    verifyEmail: Joi.object({
        token: Joi.string().required(),
    }),

    // Password reset request
    forgotPassword: Joi.object({
        email: Joi.string().email().lowercase().required(),
    }),

    // Password reset
    resetPassword: Joi.object({
        token: Joi.string().required(),
        password: Joi.string().min(8).max(128).required(),
    }),

    // Create course
    createCourse: Joi.object({
        title: Joi.string().trim().min(5).max(200).required(),
        description: Joi.string().trim().min(20).max(2000).required(),
        shortDescription: Joi.string().trim().max(300),
        category: Joi.string()
            .valid(
                'Web Development',
                'Mobile Development',
                'Data Science',
                'Machine Learning',
                'Design',
                'Business',
                'Marketing',
                'Photography',
                'Music',
                'Other'
            )
            .required(),
        level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced').default('Beginner'),
        language: Joi.string().default('English'),
        price: Joi.number().min(0).required(),
        isFree: Joi.boolean().default(false),
        requirements: Joi.array().items(Joi.string()),
        learningOutcomes: Joi.array().items(Joi.string()),
        tags: Joi.array().items(Joi.string()),
    }),

    // Create lesson
    createLesson: Joi.object({
        title: Joi.string().trim().min(3).max(200).required(),
        description: Joi.string().max(1000),
        videoUrl: Joi.string().uri().required(),
        duration: Joi.number().min(0).required(),
        order: Joi.number().min(1).required(),
        isFree: Joi.boolean().default(false),
    }),

    // Create quiz
    createQuiz: Joi.object({
        title: Joi.string().trim().required(),
        description: Joi.string(),
        questions: Joi.array()
            .items(
                Joi.object({
                    question: Joi.string().required(),
                    options: Joi.array().items(Joi.string()).min(2).max(6).required(),
                    correctAnswer: Joi.number().min(0).required(),
                    explanation: Joi.string(),
                    points: Joi.number().min(1).default(1),
                })
            )
            .min(1)
            .required(),
        passingScore: Joi.number().min(0).max(100).default(70),
        timeLimit: Joi.number().min(1).default(30),
        attemptsAllowed: Joi.number().min(1).default(3),
    }),

    // MongoDB ObjectId
    objectId: Joi.object({
        id: Joi.string()
            .regex(/^[0-9a-fA-F]{24}$/)
            .required(),
    }),
};
