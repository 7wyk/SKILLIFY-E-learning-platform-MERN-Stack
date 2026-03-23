import axios from 'axios';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'deepseek/deepseek-chat';
const TIMEOUT_MS = 30000;

/**
 * Sanitize AI text to prevent XSS
 * @param {String} text
 * @returns {String} sanitized text
 */
export const sanitizeAIText = (text) => {
    if (!text || typeof text !== 'string') return '';
    return text
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<[^>]+>/g, '')
        .trim();
};

/**
 * Call OpenRouter API
 * @param {Array} messages - Chat messages array
 * @returns {String} AI response text
 */
const callOpenRouter = async (messages) => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw { code: 'AI_AUTH_ERROR', message: 'OpenRouter API key not configured' };
    }

    let lastError;
    const maxRetries = 2;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const response = await axios.post(
                OPENROUTER_API_URL,
                {
                    model: MODEL,
                    messages,
                    temperature: 0.7,
                    max_tokens: 1024,
                },
                {
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                        'Content-Type': 'application/json',
                        'HTTP-Referer': process.env.CLIENT_URL || 'http://localhost:5173',
                        'X-Title': 'Skillify E-Learning Platform',
                    },
                    timeout: TIMEOUT_MS,
                }
            );

            const text = response.data?.choices?.[0]?.message?.content;
            if (!text) {
                throw { code: 'AI_EMPTY_RESPONSE', message: 'Empty response from AI' };
            }
            return text;
        } catch (error) {
            lastError = error;

            // Don't retry on auth errors or already-coded errors
            if (error.code === 'AI_AUTH_ERROR' || error.code === 'AI_EMPTY_RESPONSE') throw error;
            if (error.response?.status === 401) {
                throw { code: 'AI_AUTH_ERROR', message: 'Invalid OpenRouter API key' };
            }
            if (error.response?.status === 429) {
                throw { code: 'AI_RATE_LIMITED', message: 'OpenRouter rate limit exceeded' };
            }
            if (error.code === 'ECONNABORTED') {
                throw { code: 'AI_TIMEOUT', message: 'AI request timed out' };
            }

            if (attempt < maxRetries) {
                await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
            }
        }
    }

    throw { code: 'AI_GENERATION_FAILED', message: 'AI request failed after multiple attempts', originalError: lastError?.message };
};

/**
 * Ask a question about a lesson using AI
 * @param {String} lessonContent - Combined lesson title, description and content
 * @param {String} question - Student's question
 * @returns {String} AI answer
 */
export const askLessonAssistant = async (lessonContent, question) => {
    const maxContentLength = 3000;
    const truncatedContent =
        lessonContent && lessonContent.length > maxContentLength
            ? lessonContent.substring(0, maxContentLength) + '...'
            : lessonContent || 'No content available';

    const constructedPrompt = `You are an expert AI tutor helping students understand lesson content.

Lesson content:
${truncatedContent}

Student question:
${question}

Explain clearly using simple language and examples. Be concise and helpful.`;

    const messages = [
        {
            role: 'system',
            content: 'You are an expert tutor helping students understand lessons clearly. Always be encouraging, accurate, and use simple examples.',
        },
        {
            role: 'user',
            content: constructedPrompt,
        },
    ];

    const rawAnswer = await callOpenRouter(messages);
    return sanitizeAIText(rawAnswer);
};

/**
 * Generate 5 revision flashcards from lesson content
 * @param {String} lessonContent - Combined lesson content
 * @returns {Array} Array of { question, answer } objects
 */
export const generateFlashcards = async (lessonContent) => {
    const maxContentLength = 3000;
    const truncatedContent =
        lessonContent && lessonContent.length > maxContentLength
            ? lessonContent.substring(0, maxContentLength) + '...'
            : lessonContent || 'No content available';

    const prompt = `Generate 5 revision flashcards from this lesson content.

Lesson content:
${truncatedContent}

Return ONLY a valid JSON array in exactly this format (no markdown, no code blocks, no extra text):
[
  { "question": "Question here?", "answer": "Answer here." },
  { "question": "Question here?", "answer": "Answer here." }
]

Make questions test key concepts. Answers should be concise (1-3 sentences).`;

    const messages = [
        {
            role: 'system',
            content: 'You are an expert educational content creator. Return only valid JSON arrays when asked for flashcards.',
        },
        {
            role: 'user',
            content: prompt,
        },
    ];

    const rawResponse = await callOpenRouter(messages);

    // Parse JSON response
    try {
        // Remove possible markdown code fences
        let cleanText = rawResponse.trim()
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();

        const parsed = JSON.parse(cleanText);

        if (!Array.isArray(parsed)) {
            throw new Error('Response is not an array');
        }

        // Validate and sanitize each flashcard
        return parsed.map((card, index) => {
            if (!card.question || !card.answer) {
                throw new Error(`Flashcard ${index + 1} missing question or answer`);
            }
            return {
                question: sanitizeAIText(String(card.question)),
                answer: sanitizeAIText(String(card.answer)),
            };
        });
    } catch (error) {
        throw {
            code: 'AI_PARSE_ERROR',
            message: 'Failed to parse flashcard response from AI',
            originalError: error.message,
        };
    }
};

/**
 * Generate multiple-choice quiz questions from a topic/lesson context
 * @param {String} topic - Topic or lesson content to base questions on
 * @param {Number} count - Number of questions to generate (default 5)
 * @returns {Array} Array of { question, options, correctAnswer, explanation }
 */
export const generateQuizQuestions = async (topic, count = 5) => {
    const prompt = `Generate ${count} multiple-choice quiz questions about the following topic.

Topic: ${topic}

Return ONLY a valid JSON array. No markdown, no code blocks, no extra text. Format:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this is correct."
  }
]

Rules:
- Each question must have exactly 4 options
- correctAnswer is the index (0-3) of the correct option
- Questions should test understanding, not just recall
- Keep options concise (max 15 words each)
- Make wrong options plausible, not obviously wrong`;

    const messages = [
        {
            role: 'system',
            content: 'You are an expert quiz creator. Always return valid JSON arrays only, with no extra text or formatting.',
        },
        {
            role: 'user',
            content: prompt,
        },
    ];

    const rawResponse = await callOpenRouter(messages);

    try {
        let cleanText = rawResponse.trim()
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();

        const parsed = JSON.parse(cleanText);

        if (!Array.isArray(parsed)) {
            throw new Error('Response is not an array');
        }

        return parsed.map((q, index) => {
            if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
                throw new Error(`Question ${index + 1} is malformed`);
            }
            if (typeof q.correctAnswer !== 'number' || q.correctAnswer < 0 || q.correctAnswer > 3) {
                throw new Error(`Question ${index + 1} has invalid correctAnswer`);
            }
            return {
                question: sanitizeAIText(String(q.question)),
                options: q.options.map(o => sanitizeAIText(String(o))),
                correctAnswer: q.correctAnswer,
                explanation: q.explanation ? sanitizeAIText(String(q.explanation)) : '',
                points: 1,
            };
        });
    } catch (error) {
        throw {
            code: 'AI_PARSE_ERROR',
            message: 'Failed to parse quiz questions from AI',
            originalError: error.message,
        };
    }
};

export default { askLessonAssistant, generateFlashcards, generateQuizQuestions };

