import { MongoMemoryServer } from 'mongodb-memory-server';
import { createTestServer, closeTestServer } from './helpers/testServer.js';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeAll, afterAll, describe, it, expect } from '@jest/globals';

import app from '../src/app.js';
import Course from '../src/models/Course.js';
import Lesson from '../src/models/Lesson.js';
import Quiz from '../src/models/Quiz.js';
import User from '../src/models/User.js';

/**
 * Resource-ownership authorization.
 *
 * Every test drives the real HTTP stack: an instructor holding a valid token for
 * another instructor's resource must be rejected on the server, regardless of
 * what the frontend does.
 */

let mongod;
let server;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createUser = async ({ name, email, password = 'password123', role }) => {
    await request(server).post('/api/auth/register').send({ name, email, password, role });

    const loginRes = await request(server).post('/api/auth/login').send({ email, password });

    return {
        token: loginRes.body?.tokens?.accessToken,
        id: loginRes.body?.user?.id || loginRes.body?.user?._id,
    };
};

let instructorA;
let instructorB;
let admin;
let student;

beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('skillify-ownership'));
    await Course.createIndexes();
    server = await createTestServer(app);

    instructorA = await createUser({
        name: 'Alice Instructor',
        email: 'alice@example.com',
        role: 'instructor',
    });

    instructorB = await createUser({
        name: 'Bob Instructor',
        email: 'bob@example.com',
        role: 'instructor',
    });

    student = await createUser({
        name: 'Sam Student',
        email: 'sam-owner@example.com',
        role: 'student',
    });

    admin = await createUser({
        name: 'Ada Admin',
        email: 'admin-owner@example.com',
        role: 'student',
    });
    // Admin accounts are provisioned out-of-band, never via self-registration.
    await User.findByIdAndUpdate(admin.id, { role: 'admin' });
});

afterAll(async () => {
    await closeTestServer(server);
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
});

const createCourse = async (token, title) => {
    const res = await request(server)
        .post('/api/courses')
        .set(auth(token))
        .send({
            title,
            description: `${title} description for ownership tests`,
            category: 'Other',
        });

    expect(res.status).toBe(201);
    return res.body.data;
};

describe('Course ownership', () => {
    let courseA;
    let courseB;

    beforeAll(async () => {
        courseA = await createCourse(instructorA.token, 'Alice Course');
        courseB = await createCourse(instructorB.token, 'Bob Course');
    });

    it("lists only the instructor's own courses", async () => {
        const resA = await request(server).get('/api/courses/my-courses').set(auth(instructorA.token));
        expect(resA.status).toBe(200);
        expect(resA.body.data.map((c) => c._id)).toEqual([courseA._id]);

        const resB = await request(server).get('/api/courses/my-courses').set(auth(instructorB.token));
        expect(resB.body.data.map((c) => c._id)).toEqual([courseB._id]);
    });

    it('lists every course for an admin', async () => {
        const res = await request(server).get('/api/courses/my-courses').set(auth(admin.token));
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
    });

    it("rejects instructor B updating instructor A's course", async () => {
        const res = await request(server)
            .put(`/api/courses/${courseA._id}`)
            .set(auth(instructorB.token))
            .send({ title: 'Hijacked Title', status: 'published' });

        expect(res.status).toBe(403);

        const stored = await Course.findById(courseA._id);
        expect(stored.title).toBe('Alice Course');
        expect(stored.status).not.toBe('published');
    });

    it("rejects instructor B deleting instructor A's course", async () => {
        const res = await request(server)
            .delete(`/api/courses/${courseA._id}`)
            .set(auth(instructorB.token));

        expect(res.status).toBe(403);
        expect(await Course.findById(courseA._id)).not.toBeNull();
    });

    it('does not let an owner reassign their course or change its price', async () => {
        const res = await request(server)
            .put(`/api/courses/${courseA._id}`)
            .set(auth(instructorA.token))
            .send({
                title: 'Alice Course Updated',
                instructor: instructorB.id,
                price: 0,
                isFree: true,
                enrollmentCount: 9999,
            });

        expect(res.status).toBe(200);

        const stored = await Course.findById(courseA._id);
        expect(stored.title).toBe('Alice Course Updated');
        expect(stored.instructor.toString()).toBe(instructorA.id);
        expect(stored.price).toBe(0);
        expect(stored.enrollmentCount).toBe(0);
    });

    it('lets an admin update and moderate any course', async () => {
        const update = await request(server)
            .put(`/api/courses/${courseB._id}`)
            .set(auth(admin.token))
            .send({ status: 'published' });

        expect(update.status).toBe(200);
        expect(update.body.data.status).toBe('published');
    });

    it('rejects students from modifying courses', async () => {
        const res = await request(server)
            .put(`/api/courses/${courseA._id}`)
            .set(auth(student.token))
            .send({ title: 'Student Edit' });

        expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown course id', async () => {
        const res = await request(server)
            .put('/api/courses/64b7f9d2a1c4e2a1b4c6d8e0')
            .set(auth(instructorA.token))
            .send({ title: 'Ghost' });

        expect(res.status).toBe(404);
    });

    it("rejects instructor B reading instructor A's course analytics", async () => {
        const res = await request(server)
            .get(`/api/analytics/course/${courseA._id}/overview`)
            .set(auth(instructorB.token));

        expect(res.status).toBe(403);

        const allowed = await request(server)
            .get(`/api/analytics/course/${courseA._id}/overview`)
            .set(auth(instructorA.token));

        expect(allowed.status).toBe(200);
    });

    it("rejects announcements posted by a non-owner instructor", async () => {
        const res = await request(server)
            .post('/api/announcements')
            .set(auth(instructorB.token))
            .send({ courseId: courseA._id, title: 'Spam', content: 'Should not be posted' });

        expect(res.status).toBe(403);
    });

    it("hides lesson video URLs and quiz answer keys from the public course payload", async () => {
        const lesson = await request(server)
            .post('/api/lessons')
            .set(auth(instructorA.token))
            .send({ courseId: courseA._id, title: 'Public Lesson' });

        expect(lesson.status).toBe(201);

        const quiz = await request(server)
            .post('/api/quizzes')
            .set(auth(instructorA.token))
            .send({
                courseId: courseA._id,
                title: 'Public Quiz',
                questions: [
                    {
                        question: 'Which one is correct?',
                        options: ['A', 'B'],
                        correctAnswer: 1,
                        explanation: 'Secret explanation',
                    },
                ],
            });

        expect(quiz.status).toBe(201);

        const res = await request(server).get(`/api/courses/${courseA._id}`);
        expect(res.status).toBe(200);

        expect(res.body.data.lessons[0].videoUrl).toBeUndefined();
        expect(res.body.data.quizzes[0].questions[0].correctAnswer).toBeUndefined();
        expect(res.body.data.quizzes[0].questions[0].explanation).toBeUndefined();
        expect(res.body.data.enrollmentPrice).toBeUndefined();
    });
});

describe('Lesson and quiz ownership', () => {
    let courseA;
    let lessonId;
    let quizId;

    beforeAll(async () => {
        courseA = await createCourse(instructorA.token, 'Alice Content Course');

        const lessonRes = await request(server)
            .post('/api/lessons')
            .set(auth(instructorA.token))
            .send({ courseId: courseA._id, title: 'Alice Lesson' });
        lessonId = lessonRes.body.data._id;

        const quizRes = await request(server)
            .post('/api/quizzes')
            .set(auth(instructorA.token))
            .send({
                courseId: courseA._id,
                title: 'Alice Quiz',
                questions: [{ question: 'Q1', options: ['A', 'B'], correctAnswer: 0 }],
            });
        quizId = quizRes.body.data._id;
    });

    it("rejects instructor B adding a lesson to A's course", async () => {
        const res = await request(server)
            .post('/api/lessons')
            .set(auth(instructorB.token))
            .send({ courseId: courseA._id, title: 'Injected Lesson' });

        expect(res.status).toBe(403);
        expect(await Lesson.countDocuments({ course: courseA._id })).toBe(1);
    });

    it("rejects instructor B updating and deleting A's lesson", async () => {
        const update = await request(server)
            .put(`/api/lessons/${lessonId}`)
            .set(auth(instructorB.token))
            .send({ title: 'Hijacked Lesson' });

        expect(update.status).toBe(403);

        const remove = await request(server)
            .delete(`/api/lessons/${lessonId}`)
            .set(auth(instructorB.token));

        expect(remove.status).toBe(403);

        const stored = await Lesson.findById(lessonId);
        expect(stored).not.toBeNull();
        expect(stored.title).toBe('Alice Lesson');
    });

    it("rejects instructor B uploading a video to A's lesson", async () => {
        const res = await request(server)
            .post(`/api/lessons/${lessonId}/video`)
            .set(auth(instructorB.token));

        // Ownership is checked before the multipart body is processed.
        expect(res.status).toBe(403);
    });

    it("rejects instructor B creating a quiz on A's course", async () => {
        const res = await request(server)
            .post('/api/quizzes')
            .set(auth(instructorB.token))
            .send({
                courseId: courseA._id,
                title: 'Injected Quiz',
                questions: [{ question: 'Q', options: ['A', 'B'], correctAnswer: 0 }],
            });

        expect(res.status).toBe(403);
        expect(await Quiz.countDocuments({ course: courseA._id })).toBe(1);
    });

    it("rejects instructor B updating and deleting A's quiz", async () => {
        const update = await request(server)
            .put(`/api/quizzes/${quizId}`)
            .set(auth(instructorB.token))
            .send({ title: 'Hijacked Quiz' });

        expect(update.status).toBe(403);

        const remove = await request(server)
            .delete(`/api/quizzes/${quizId}`)
            .set(auth(instructorB.token));

        expect(remove.status).toBe(403);
        expect(await Quiz.findById(quizId)).not.toBeNull();
    });

    it("allows instructor A to update their own lesson and quiz", async () => {
        const lessonUpdate = await request(server)
            .put(`/api/lessons/${lessonId}`)
            .set(auth(instructorA.token))
            .send({ title: 'Alice Lesson Updated' });

        expect(lessonUpdate.status).toBe(200);
        expect(lessonUpdate.body.data.title).toBe('Alice Lesson Updated');

        const quizUpdate = await request(server)
            .put(`/api/quizzes/${quizId}`)
            .set(auth(instructorA.token))
            .send({ title: 'Alice Quiz Updated' });

        expect(quizUpdate.status).toBe(200);
        expect(quizUpdate.body.data.title).toBe('Alice Quiz Updated');
    });

    it('allows an admin to manage any lesson and quiz', async () => {
        const lessonUpdate = await request(server)
            .put(`/api/lessons/${lessonId}`)
            .set(auth(admin.token))
            .send({ title: 'Admin Edited Lesson' });

        expect(lessonUpdate.status).toBe(200);

        const quizDelete = await request(server)
            .delete(`/api/quizzes/${quizId}`)
            .set(auth(admin.token));

        expect(quizDelete.status).toBe(200);
        expect(await Quiz.findById(quizId)).toBeNull();
    });

    it('rejects students from creating lessons and quizzes', async () => {
        const lessonRes = await request(server)
            .post('/api/lessons')
            .set(auth(student.token))
            .send({ courseId: courseA._id, title: 'Student Lesson' });

        expect(lessonRes.status).toBe(403);

        const quizRes = await request(server)
            .post('/api/quizzes')
            .set(auth(student.token))
            .send({ courseId: courseA._id, title: 'Student Quiz' });

        expect(quizRes.status).toBe(403);
    });
});

describe('Registration cannot grant the admin role', () => {
    it('rejects a self-registration that asks for admin', async () => {
        const res = await request(server).post('/api/auth/register').send({
            name: 'Sneaky Admin',
            email: 'sneaky@example.com',
            password: 'password123',
            role: 'admin',
        });

        expect(res.status).toBe(400);
        expect(await User.findOne({ email: 'sneaky@example.com' })).toBeNull();
    });
});
