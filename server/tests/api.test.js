import { MongoMemoryServer } from 'mongodb-memory-server';
import { createTestServer, closeTestServer } from './helpers/testServer.js';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeAll, afterAll, describe, it, expect } from '@jest/globals';

import app from '../src/app.js';
import Course from '../src/models/Course.js';
import User from '../src/models/User.js';
import Enrollment from '../src/models/Enrollment.js';

let mongod;
let server;

beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('skillify-test'));
    // The keyword search test depends on the text index being present
    await Course.createIndexes();
    server = await createTestServer(app);
});

afterAll(async () => {
    await closeTestServer(server);
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
});

/** Register + log in, returning the access token and user record. */
const createUser = async ({ name, email, password, role }) => {
    const registerRes = await request(server)
        .post('/api/auth/register')
        .send({ name, email, password, role });

    const loginRes = await request(server)
        .post('/api/auth/login')
        .send({ email, password });

    return {
        registerRes,
        loginRes,
        token: loginRes.body?.tokens?.accessToken,
        refreshToken: loginRes.body?.tokens?.refreshToken,
        user: loginRes.body?.user,
    };
};

describe('Health and error handling', () => {
    it('exposes a health-check endpoint', async () => {
        const res = await request(server).get('/health');
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it('returns a JSON 404 for unknown routes', async () => {
        const res = await request(server).get('/api/does-not-exist');
        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({ success: false, message: 'Route not found' });
    });
});

describe('Authentication', () => {
    const student = { name: 'Ada Student', email: 'ada@example.com', password: 'password123', role: 'student' };

    it('registers a new user and hashes the password', async () => {
        const { registerRes } = await createUser(student);

        expect(registerRes.status).toBe(201);
        expect(registerRes.body.success).toBe(true);
        expect(registerRes.body.user.email).toBe(student.email);

        // The password must never be stored in clear text
        const stored = await User.findOne({ email: student.email }).select('+password');
        expect(stored.password).not.toBe(student.password);
        expect(stored.password).toMatch(/^\$2[aby]\$/);
    });

    it('rejects a duplicate registration', async () => {
        const res = await request(server).post('/api/auth/register').send(student);
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });

    it('rejects invalid credentials', async () => {
        const res = await request(server)
            .post('/api/auth/login')
            .send({ email: student.email, password: 'wrong-password' });
        expect(res.status).toBe(401);
    });

    it('logs in and returns usable access and refresh tokens', async () => {
        const res = await request(server)
            .post('/api/auth/login')
            .send({ email: student.email, password: student.password });

        expect(res.status).toBe(200);
        expect(res.body.tokens.accessToken).toBeTruthy();
        expect(res.body.tokens.refreshToken).toBeTruthy();
        expect(res.body.user.password).toBeUndefined();
    });

    it('returns the current user for a valid token', async () => {
        const { token } = await createUser({ ...student, email: 'me@example.com' });
        const res = await request(server).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.user.email).toBe('me@example.com');
    });

    it('rejects a request without a token', async () => {
        const res = await request(server).get('/api/auth/me');
        expect(res.status).toBe(401);
    });

    it('rejects a tampered token', async () => {
        const res = await request(server).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
        expect(res.status).toBe(401);
    });

    it('rotates the refresh token and rejects the old one afterwards', async () => {
        const { refreshToken } = await createUser({
            ...student,
            email: 'refresh@example.com',
        });

        const first = await request(server)
            .post('/api/auth/refresh-token')
            .send({ refreshToken });
        expect(first.status).toBe(200);
        expect(first.body.accessToken).toBeTruthy();
        expect(first.body.refreshToken).not.toBe(refreshToken);

        // The rotated-away token must no longer be usable
        const reused = await request(server)
            .post('/api/auth/refresh-token')
            .send({ refreshToken });
        expect(reused.status).toBe(401);
    });

    it('accepts the refresh token from the cookie when the body omits it', async () => {
        const { refreshToken } = await createUser({
            ...student,
            email: 'cookie@example.com',
        });

        const res = await request(server)
            .post('/api/auth/refresh-token')
            .set('Cookie', [`refreshToken=${refreshToken}`]);

        expect(res.status).toBe(200);
        expect(res.body.accessToken).toBeTruthy();
    });

    it('rejects weak passwords at validation time', async () => {
        const res = await request(server)
            .post('/api/auth/register')
            .send({ name: 'Weak Pass', email: 'weak@example.com', password: 'short' });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Validation error');
    });
});

describe('Role-based authorization', () => {
    it('blocks students from admin endpoints', async () => {
        const { token } = await createUser({
            name: 'Blocked Student',
            email: 'blocked@example.com',
            password: 'password123',
            role: 'student',
        });

        const res = await request(server).get('/api/admin/users').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(403);
    });

    it('allows admins to list users', async () => {
        const { token, user } = await createUser({
            name: 'Root Admin',
            email: 'root@example.com',
            password: 'password123',
            role: 'student',
        });

        // Promotion to admin is a privileged operation, so it is done directly here
        await User.findByIdAndUpdate(user.id, { role: 'admin' });

        const res = await request(server).get('/api/admin/users').set('Authorization', `Bearer ${token}`);
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data.users)).toBe(true);
    });

    it('blocks students from creating courses', async () => {
        const { token } = await createUser({
            name: 'Student Creator',
            email: 'student-creator@example.com',
            password: 'password123',
            role: 'student',
        });

        const res = await request(server)
            .post('/api/courses')
            .set('Authorization', `Bearer ${token}`)
            .send({ title: 'Hacked Course', description: 'Should not exist', category: 'Other' });

        expect(res.status).toBe(403);
    });
});

describe('Course lifecycle', () => {
    let instructorToken;
    let studentToken;
    let courseId;

    beforeAll(async () => {
        const instructor = await createUser({
            name: 'Ingrid Instructor',
            email: 'ingrid@example.com',
            password: 'password123',
            role: 'instructor',
        });
        instructorToken = instructor.token;

        const student = await createUser({
            name: 'Sam Student',
            email: 'sam@example.com',
            password: 'password123',
            role: 'student',
        });
        studentToken = student.token;
    });

    it('lets an instructor create a course', async () => {
        const res = await request(server)
            .post('/api/courses')
            .set('Authorization', `Bearer ${instructorToken}`)
            .send({
                title: 'Jest Testing Masterclass',
                description: 'Learn automated testing from scratch with real examples.',
                shortDescription: 'Testing with Jest and Supertest',
                category: 'Web Development',
                level: 'Beginner',
            });

        expect(res.status).toBe(201);
        expect(res.body.data.title).toBe('Jest Testing Masterclass');
        expect(res.body.data.status).toBe('draft');
        // Courses are free: no price is attached and enrollment never charges.
        expect(res.body.data.isFree).toBe(true);
        expect(res.body.data.price).toBe(0);
        courseId = res.body.data._id;
    });

    it('lists courses publicly', async () => {
        const res = await request(server).get('/api/courses');
        expect(res.status).toBe(200);
        expect(res.body.data.length).toBeGreaterThan(0);
        expect(res.body.pagination).toBeDefined();
    });

    it('supports keyword search without breaking pagination totals', async () => {
        const res = await request(server).get('/api/courses').query({ search: 'Supertest' });
        expect(res.status).toBe(200);
        expect(res.body.data.length).toBe(1);
    });

    it('updates a course', async () => {
        const res = await request(server)
            .put(`/api/courses/${courseId}`)
            .set('Authorization', `Bearer ${instructorToken}`)
            .send({ status: 'published' });

        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe('published');
    });

    it('returns 404 for a course that does not exist', async () => {
        const res = await request(server).get('/api/courses/64b7f9d2a1c4e2a1b4c6d8e0');
        expect(res.status).toBe(404);
    });

    it('enrolls a student directly, with no payment step', async () => {
        const student = await User.findOne({ email: 'sam@example.com' });

        const res = await request(server)
            .post(`/api/courses/${courseId}/enroll`)
            .set('Authorization', `Bearer ${studentToken}`);

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(
            await Enrollment.countDocuments({ student: student._id, course: courseId })
        ).toBe(1);

        const refreshed = await User.findById(student._id);
        expect(refreshed.enrolledCourses.map(String)).toContain(courseId);

        const storedCourse = await Course.findById(courseId);
        expect(storedCourse.enrollmentCount).toBe(1);
    });

    it('rejects a duplicate enrollment', async () => {
        const student = await User.findOne({ email: 'sam@example.com' });

        const res = await request(server)
            .post(`/api/courses/${courseId}/enroll`)
            .set('Authorization', `Bearer ${studentToken}`);

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/already enrolled/i);
        expect(
            await Enrollment.countDocuments({ student: student._id, course: courseId })
        ).toBe(1);
    });

    it('requires authentication to enroll', async () => {
        const res = await request(server).post(`/api/courses/${courseId}/enroll`);
        expect(res.status).toBe(401);
    });

    it('lists enrolled courses with progress', async () => {
        const res = await request(server)
            .get('/api/courses/enrolled')
            .set('Authorization', `Bearer ${studentToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data[0]._id).toBe(courseId);
        expect(res.body.data[0].progress).toBe(0);
    });

    describe('Lessons and progress', () => {
        let lessonId;

        it('creates a lesson for the course', async () => {
            const res = await request(server)
                .post('/api/lessons')
                .set('Authorization', `Bearer ${instructorToken}`)
                .send({ courseId, title: 'Introduction to Jest', description: 'Why testing matters' });

            expect(res.status).toBe(201);
            expect(res.body.data.title).toBe('Introduction to Jest');
            lessonId = res.body.data._id;

            const course = await Course.findById(courseId);
            expect(course.lessons.map(String)).toContain(lessonId);
        });

        it('returns the lesson to an enrolled student', async () => {
            const res = await request(server)
                .get(`/api/lessons/${lessonId}`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.description).toBe('Why testing matters');
        });

        it('blocks lessons in a course the student is not enrolled in', async () => {
            const otherCourse = await request(server)
                .post('/api/courses')
                .set('Authorization', `Bearer ${instructorToken}`)
                .send({
                    title: 'Closed Course',
                    description: 'Enrollment is required to view its lessons',
                    category: 'Other',
                });

            const otherLesson = await request(server)
                .post('/api/lessons')
                .set('Authorization', `Bearer ${instructorToken}`)
                .send({ courseId: otherCourse.body.data._id, title: 'Locked Lesson' });

            const res = await request(server)
                .get(`/api/lessons/${otherLesson.body.data._id}`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(res.status).toBe(403);
        });

        it('marks a lesson complete and does not double count it', async () => {
            const first = await request(server)
                .post(`/api/progress/${courseId}/lessons/${lessonId}/complete`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(first.status).toBe(200);
            expect(first.body.data.completedLessons).toHaveLength(1);
            expect(first.body.data.completionPercentage).toBe(100);

            const second = await request(server)
                .post(`/api/progress/${courseId}/lessons/${lessonId}/complete`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(second.status).toBe(200);
            expect(second.body.data.completedLessons).toHaveLength(1);
        });

        it('rejects a lesson that does not belong to the course', async () => {
            const other = await Course.create({
                title: 'Unrelated Course',
                description: 'Another course for isolation checks',
                category: 'Other',
                instructor: new mongoose.Types.ObjectId(),
            });

            const res = await request(server)
                .post(`/api/progress/${other._id}/lessons/${lessonId}/complete`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(res.status).toBe(400);
            expect(res.body.message).toMatch(/does not belong/i);
        });

        it('returns progress for the course', async () => {
            const res = await request(server)
                .get(`/api/progress/${courseId}`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(res.status).toBe(200);
            expect(res.body.data.completionPercentage).toBe(100);
        });
    });

    describe('Quizzes', () => {
        let quizId;

        it('creates a quiz with graded questions', async () => {
            const res = await request(server)
                .post('/api/quizzes')
                .set('Authorization', `Bearer ${instructorToken}`)
                .send({
                    courseId,
                    title: 'Jest Basics',
                    passingScore: 50,
                    questions: [
                        { question: 'What is Jest?', options: ['Runner', 'Browser', 'DB', 'OS'], correctAnswer: 0, points: 1 },
                        { question: 'Which matcher asserts equality?', options: ['toBe', 'click', 'send', 'open'], correctAnswer: 0, points: 1 },
                    ],
                });

            expect(res.status).toBe(201);
            quizId = res.body.data._id;
        });

        it('never exposes correct answers to students', async () => {
            const res = await request(server)
                .get(`/api/quizzes/${quizId}`)
                .set('Authorization', `Bearer ${studentToken}`);

            expect(res.status).toBe(200);
            res.body.data.questions.forEach((q) => {
                expect(q.correctAnswer).toBeUndefined();
                expect(q.explanation).toBeUndefined();
            });
        });

        it('grades a submission and records the result', async () => {
            const res = await request(server)
                .post(`/api/quizzes/${quizId}/submit`)
                .set('Authorization', `Bearer ${studentToken}`)
                .send({ answers: [0, 1] });

            expect(res.status).toBe(200);
            expect(res.body.data.score).toBe(1);
            expect(res.body.data.totalPoints).toBe(2);
            expect(res.body.data.percentage).toBe(50);
            expect(res.body.data.passed).toBe(true);
        });

        it('rejects a malformed submission payload', async () => {
            const res = await request(server)
                .post(`/api/quizzes/${quizId}/submit`)
                .set('Authorization', `Bearer ${studentToken}`)
                .send({ answers: 'not-an-array' });

            expect(res.status).toBe(400);
        });
    });
});

describe('Removed payment, subscription and email integrations', () => {
    it('no longer mounts the payment routes', async () => {
        const res = await request(server).get('/api/payments/history');
        expect(res.status).toBe(404);
    });

    it('no longer mounts the subscription routes', async () => {
        const res = await request(server).get('/api/subscriptions/plans');
        expect(res.status).toBe(404);
    });

    it('no longer mounts payment webhooks', async () => {
        const res = await request(server)
            .post('/api/webhooks/stripe')
            .set('Content-Type', 'application/json')
            .send({ type: 'payment_intent.succeeded' });

        expect(res.status).toBe(404);
    });

    it('no longer exposes email-dependent password recovery', async () => {
        const res = await request(server)
            .post('/api/auth/forgot-password')
            .send({ email: 'ada@example.com' });

        expect(res.status).toBe(404);
    });
});
