import { GoogleGenerativeAI } from '@google/generative-ai';
import config from '../config/config.js';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

/**
 * Generate quiz questions using Gemini AI
 * @param {Object} lessonData - Lesson content and metadata
 * @param {Object} options - Generation options
 * @returns {Promise<Array>} Generated questions
 */
export const generateQuizQuestions = async (lessonData, options = {}) => {
    const {
        numberOfQuestions = 5,
        difficulty = 'intermediate',
        maxRetries = 2,
        timeout = 30000
    } = options;

    // Validate inputs
    if (numberOfQuestions < 1 || numberOfQuestions > 20) {
        throw new Error('Number of questions must be between 1 and 20');
    }

    const validDifficulties = ['beginner', 'intermediate', 'advanced'];
    if (!validDifficulties.includes(difficulty)) {
        throw new Error(`Difficulty must be one of: ${validDifficulties.join(', ')}`);
    }

    // Format prompt
    const prompt = formatPrompt(lessonData, numberOfQuestions, difficulty);

    // Call AI with retry logic
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const questions = await callGeminiAPI(prompt, timeout);

            // Validate and return
            validateGeneratedQuestions(questions, numberOfQuestions);
            return questions;
        } catch (error) {
            lastError = error;
            console.error(`AI generation attempt ${attempt + 1} failed:`, error.message);

            // Don't retry on validation errors
            if (error.code === 'VALIDATION_ERROR') {
                throw error;
            }

            // Wait before retry (exponential backoff)
            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
            }
        }
    }

    // All retries failed
    throw {
        code: 'AI_GENERATION_FAILED',
        message: 'Failed to generate quiz after multiple attempts',
        originalError: lastError
    };
};

/**
 * Format lesson data into AI prompt
 * @param {Object} lessonData - Lesson content
 * @param {Number} numberOfQuestions - Number of questions to generate
 * @param {String} difficulty - Difficulty level
 * @returns {String} Formatted prompt
 */
const formatPrompt = (lessonData, numberOfQuestions, difficulty) => {
    const { title, description, content } = lessonData;

    // Truncate content if too long (Gemini has token limits)
    const maxContentLength = 3000;
    const truncatedContent = content && content.length > maxContentLength
        ? content.substring(0, maxContentLength) + '...'
        : content;

    return `You are an expert educational quiz generator. Generate exactly ${numberOfQuestions} multiple-choice questions based on the following lesson content.

**Lesson Title:** ${title || 'Untitled Lesson'}

**Lesson Description:** ${description || 'No description provided'}

**Lesson Content:**
${truncatedContent || 'No content provided'}

**Difficulty Level:** ${difficulty}

**Requirements:**
1. Generate EXACTLY ${numberOfQuestions} questions
2. Each question must have EXACTLY 4 options (A, B, C, D)
3. Only ONE correct answer per question
4. Include a brief explanation (1-2 sentences) for each correct answer
5. Questions should test understanding and application, not just memorization
6. Difficulty should match the "${difficulty}" level
7. Questions should be clear, unambiguous, and relevant to the lesson content

**CRITICAL: Return ONLY valid JSON in this EXACT format (no markdown, no code blocks, no extra text):**

{
  "questions": [
    {
      "question": "What is the main concept explained in this lesson?",
      "options": [
        "Option A text here",
        "Option B text here",
        "Option C text here",
        "Option D text here"
      ],
      "correctAnswer": 0,
      "explanation": "Brief explanation of why this is correct."
    }
  ]
}

**IMPORTANT:** 
- correctAnswer must be 0, 1, 2, or 3 (index of the correct option)
- Return ONLY the JSON object, nothing else
- Do not include markdown formatting or code blocks`;
};

/**
 * Call Gemini API with timeout
 * @param {String} prompt - AI prompt
 * @param {Number} timeout - Timeout in milliseconds
 * @returns {Promise<Array>} Generated questions
 */
const callGeminiAPI = async (prompt, timeout) => {
    try {
        // Create timeout promise
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject({
                code: 'AI_TIMEOUT',
                message: 'AI request timed out'
            }), timeout);
        });

        // Create AI call promise
        const aiPromise = (async () => {
            const model = genAI.getGenerativeModel({
                model: 'gemini-1.5-flash',
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 2048,
                    topP: 0.8,
                    topK: 40,
                }
            });

            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // Parse response
            return parseAIResponse(text);
        })();

        // Race between AI call and timeout
        return await Promise.race([aiPromise, timeoutPromise]);

    } catch (error) {
        // Handle specific Gemini errors
        if (error.message?.includes('API key')) {
            throw {
                code: 'AI_AUTH_ERROR',
                message: 'Invalid or missing Gemini API key'
            };
        }

        if (error.message?.includes('quota')) {
            throw {
                code: 'AI_QUOTA_EXCEEDED',
                message: 'Gemini API quota exceeded'
            };
        }

        // Re-throw if already formatted
        if (error.code) {
            throw error;
        }

        // Generic error
        throw {
            code: 'AI_API_ERROR',
            message: 'Gemini API error',
            originalError: error.message
        };
    }
};

/**
 * Parse AI response text to JSON
 * @param {String} text - AI response text
 * @returns {Array} Parsed questions
 */
const parseAIResponse = (text) => {
    try {
        // Remove markdown code blocks if present
        let cleanText = text.trim();

        // Remove ```json and ``` if present
        cleanText = cleanText.replace(/^```json\s*/i, '');
        cleanText = cleanText.replace(/^```\s*/i, '');
        cleanText = cleanText.replace(/\s*```$/i, '');
        cleanText = cleanText.trim();

        // Parse JSON
        const parsed = JSON.parse(cleanText);

        // Extract questions array
        if (!parsed.questions || !Array.isArray(parsed.questions)) {
            throw new Error('Response missing questions array');
        }

        return parsed.questions;

    } catch (error) {
        console.error('Failed to parse AI response:', text);
        throw {
            code: 'AI_PARSE_ERROR',
            message: 'Failed to parse AI response',
            originalError: error.message
        };
    }
};

/**
 * Validate generated questions
 * @param {Array} questions - Generated questions
 * @param {Number} expectedCount - Expected number of questions
 */
const validateGeneratedQuestions = (questions, expectedCount) => {
    if (!Array.isArray(questions)) {
        throw {
            code: 'VALIDATION_ERROR',
            message: 'Questions must be an array'
        };
    }

    if (questions.length === 0) {
        throw {
            code: 'VALIDATION_ERROR',
            message: 'No questions generated'
        };
    }

    // Allow some flexibility in count (±2)
    if (Math.abs(questions.length - expectedCount) > 2) {
        console.warn(`Expected ${expectedCount} questions, got ${questions.length}`);
    }

    // Validate each question
    questions.forEach((q, index) => {
        // Check required fields
        if (!q.question || typeof q.question !== 'string') {
            throw {
                code: 'VALIDATION_ERROR',
                message: `Question ${index + 1}: Missing or invalid question text`
            };
        }

        if (!Array.isArray(q.options) || q.options.length !== 4) {
            throw {
                code: 'VALIDATION_ERROR',
                message: `Question ${index + 1}: Must have exactly 4 options`
            };
        }

        // Validate all options are strings
        q.options.forEach((opt, optIndex) => {
            if (typeof opt !== 'string' || opt.trim().length === 0) {
                throw {
                    code: 'VALIDATION_ERROR',
                    message: `Question ${index + 1}, Option ${optIndex + 1}: Invalid option text`
                };
            }
        });

        // Validate correctAnswer
        if (typeof q.correctAnswer !== 'number' || q.correctAnswer < 0 || q.correctAnswer > 3) {
            throw {
                code: 'VALIDATION_ERROR',
                message: `Question ${index + 1}: correctAnswer must be 0, 1, 2, or 3`
            };
        }

        // Explanation is optional but should be string if present
        if (q.explanation && typeof q.explanation !== 'string') {
            throw {
                code: 'VALIDATION_ERROR',
                message: `Question ${index + 1}: Explanation must be a string`
            };
        }

        // Add default points if not present
        if (!q.points) {
            q.points = 1;
        }
    });
};

/**
 * Format lesson context for AI
 * @param {Object} lesson - Lesson document
 * @returns {Object} Formatted lesson data
 */
export const formatLessonContext = (lesson) => {
    return {
        title: lesson.title || '',
        description: lesson.description || '',
        content: lesson.content || '',
        duration: lesson.duration || 0
    };
};

/**
 * Sanitize AI-generated text (XSS protection)
 * @param {String} text - Text to sanitize
 * @returns {String} Sanitized text
 */
export const sanitizeAIText = (text) => {
    if (!text) return '';

    // Remove HTML tags
    return text
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<[^>]+>/g, '')
        .trim();
};

/**
 * Sanitize all questions
 * @param {Array} questions - Questions to sanitize
 * @returns {Array} Sanitized questions
 */
export const sanitizeQuestions = (questions) => {
    return questions.map(q => ({
        question: sanitizeAIText(q.question),
        options: q.options.map(opt => sanitizeAIText(opt)),
        correctAnswer: q.correctAnswer,
        explanation: sanitizeAIText(q.explanation),
        points: q.points || 1
    }));
};

export default {
    generateQuizQuestions,
    formatLessonContext,
    sanitizeQuestions,
    sanitizeAIText
};
