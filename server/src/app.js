import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import config from './config/config.js';
import {
    securityHeaders,
    rateLimiter,
    sanitizeInput,
    xssProtection,
} from './middleware/security.middleware.js';

// Import routes
import authRoutes from './routes/auth.routes.js';
import lessonRoutes from './routes/lesson.routes.js';
import courseRoutes from './routes/course.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import progressRoutes from './routes/progress.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';

import aiQuizRoutes from './routes/aiQuiz.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import discussionRoutes from './routes/discussion.routes.js';
import adminRoutes from './routes/admin.routes.js';
import videoRoutes from './routes/video.routes.js';

const app = express();

// Security middleware
app.use(securityHeaders);
app.use(rateLimiter);

// CORS configuration - allow both common Vite ports
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    config.clientUrl
].filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (like mobile apps or curl requests)
            if (!origin) return callback(null, true);
            if (allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by CORS'));
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    })
);



// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Sanitization middleware
app.use(sanitizeInput);
app.use(xssProtection);

// Health check
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use('/api/ai/quiz', aiQuizRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', videoRoutes); // Mounted at /api so routes define their own full path (e.g. /videos/upload)

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        ...(config.env === 'development' && { stack: err.stack }),
    });
});

export default app;
