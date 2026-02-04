import { GoogleGenerativeAI } from '@google/generative-ai';
import config from '../config/config.js';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

/**
 * Generate quiz questions using Gemini AI
 * @param {Object} options - Quiz generation options
 * @returns {Array} Generated questions
 */
export const generateQuizQuestions = async (options) => {
    const { topic, difficulty = 'intermediate', questionCount = 5, courseContent = '' } = options;

    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `
You are an expert educational content creator. Generate ${questionCount} multiple-choice quiz questions about "${topic}".

Difficulty level: ${difficulty}
${courseContent ? `Course context: ${courseContent}` : ''}

Requirements:
1. Each question should have 4 options (A, B, C, D)
2. Only one option should be correct
3. Include a brief explanation for the correct answer
4. Questions should be clear and unambiguous
5. Difficulty should match the specified level

Return the response in the following JSON format:
{
  "questions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Explanation for the correct answer"
    }
  ]
}

Generate exactly ${questionCount} questions. Return ONLY valid JSON, no additional text.
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Parse JSON response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Invalid AI response format');
        }

        const parsed = JSON.parse(jsonMatch[0]);

        // Validate and format questions
        const questions = parsed.questions.map((q) => ({
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            points: 1,
        }));

        return questions;
    } catch (error) {
        console.error('AI quiz generation error:', error);
        throw new Error('Failed to generate quiz questions using AI');
    }
};

/**
 * Generate course description using AI
 * @param {String} title - Course title
 * @param {String} category - Course category
 * @returns {Object} Generated description and outcomes
 */
export const generateCourseDescription = async (title, category) => {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `
Generate a compelling course description for an online course titled "${title}" in the ${category} category.

Provide:
1. A detailed description (150-200 words)
2. A short description (50 words)
3. 5 learning outcomes
4. 3 requirements/prerequisites

Return in JSON format:
{
  "description": "Detailed description here",
  "shortDescription": "Short description here",
  "learningOutcomes": ["Outcome 1", "Outcome 2", ...],
  "requirements": ["Requirement 1", "Requirement 2", ...]
}

Return ONLY valid JSON, no additional text.
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Invalid AI response format');
        }

        return JSON.parse(jsonMatch[0]);
    } catch (error) {
        console.error('AI course description generation error:', error);
        throw new Error('Failed to generate course description using AI');
    }
};

/**
 * Get AI-powered learning recommendations
 * @param {Object} user - User object
 * @param {Array} completedCourses - Completed courses
 * @returns {String} Recommendations
 */
export const getAIRecommendations = async (user, completedCourses) => {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        const courseList = completedCourses.map((c) => c.title).join(', ');

        const prompt = `
Based on a student who has completed these courses: ${courseList}

Suggest 3-5 next courses or topics they should learn to advance their skills.
Keep recommendations brief and focused.

Return as a simple array of course/topic suggestions.
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error('AI recommendations error:', error);
        return 'Unable to generate recommendations at this time.';
    }
};

export default {
    generateQuizQuestions,
    generateCourseDescription,
    getAIRecommendations,
};
