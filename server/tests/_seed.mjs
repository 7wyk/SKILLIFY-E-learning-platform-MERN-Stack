/**
 * Optional demo seed for the in-memory stack (see `_devstack.mjs`).
 * Creates one instructor, one student and one admin plus a published course.
 *
 * Accounts (password: password123):
 *   priya@example.com  instructor
 *   ravi@example.com   student
 *   aisha@example.com  admin
 */
import mongoose from 'mongoose';
import User from '../src/models/User.js';

const API = 'http://127.0.0.1:5000';

const register = async (payload) => {
    const res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    return res.json();
};

const login = async (email, password) => {
    const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    const body = await res.json();
    return body?.tokens?.accessToken;
};

const call = async (token, method, path, body) => {
    const res = await fetch(`${API}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, body: await res.json() };
};

const password = 'password123';

await register({ name: 'Priya Instructor', email: 'priya@example.com', password, role: 'instructor' });
await register({ name: 'Ravi Student', email: 'ravi@example.com', password, role: 'student' });
await register({ name: 'Aisha Admin', email: 'aisha@example.com', password, role: 'student' });

await mongoose.connect('mongodb://127.0.0.1:27099/skillify-dev');
const admin = await User.findOneAndUpdate(
    { email: 'aisha@example.com' },
    { role: 'admin' },
    { new: true }
);
await mongoose.disconnect();

const instructorToken = await login('priya@example.com', password);

const course = await call(instructorToken, 'POST', '/api/courses', {
    title: 'React Fundamentals',
    description:
        'Learn components, hooks and state in this hands-on introduction to building user interfaces with React.',
    shortDescription: 'Components, hooks and state, from zero to productive.',
    category: 'Web Development',
    level: 'Beginner',
    learningOutcomes: ['Build reusable components', 'Manage state with hooks', 'Fetch and render data'],
    requirements: ['Basic JavaScript'],
});

if (course.status !== 201) {
    console.error('COURSE_CREATE_FAILED', course.status, JSON.stringify(course.body));
    process.exit(1);
}

const courseId = course.body.data._id;

const lesson = await call(instructorToken, 'POST', '/api/lessons', {
    courseId,
    title: 'Your first component',
    description: 'Anatomy of a React component.',
    isFree: true,
});
console.log('lesson:', lesson.status);

const quiz = await call(instructorToken, 'POST', '/api/quizzes', {
    courseId,
    title: 'Components check',
    questions: [
        {
            question: 'What does JSX compile to?',
            options: ['HTML', 'React.createElement calls', 'Template strings', 'Virtual DOM nodes'],
            correctAnswer: 1,
            explanation: 'JSX is syntactic sugar for React.createElement.',
        },
    ],
});
console.log('quiz:', quiz.status);

const publish = await call(instructorToken, 'PUT', `/api/courses/${courseId}`, {
    status: 'published',
});
console.log('publish:', publish.status);

console.log('SEED_OK courseId=' + courseId + ' adminId=' + admin._id);
process.exit(0);
