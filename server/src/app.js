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

import aiAssistantRoutes from './routes/aiAssistant.routes.js';
import flashcardRoutes from './routes/flashcard.routes.js';
import announcementRoutes from './routes/announcement.routes.js';
import discussionRoutes from './routes/discussion.routes.js';
import adminRoutes from './routes/admin.routes.js';
import videoRoutes from './routes/video.routes.js';
import userRoutes from './routes/user.routes.js';

const app = express();

// Proxy trust must be configured before any middleware that reads the client
// address, which is why it comes first. In production Render terminates TLS at
// a single reverse proxy and forwards the real client in X-Forwarded-For;
// trusting exactly that one hop makes req.ip — and therefore express-rate-limit's
// key — the client address instead of the proxy's. A hop count is used rather
// than `true`, which would trust any caller-supplied X-Forwarded-For value.
// Locally (trustProxy = 0) the header is not trusted at all.
if (config.trustProxy > 0) {
    app.set('trust proxy', config.trustProxy);
}

// Security middleware
app.use(securityHeaders);
app.use(rateLimiter);

// CORS configuration.
//
// `localhost` and `127.0.0.1` are distinct origins, so both spellings of the
// Vite dev ports must be allowed or the browser's preflight fails. In production
// only CLIENT_URL (the deployed frontend) is accepted.
const devOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
];

const allowedOrigins = new Set(
    [config.clientUrl, ...(config.env === 'production' ? [] : devOrigins)].filter(Boolean)
);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (mobile apps, curl, server-to-server)
            if (!origin) return callback(null, true);

            // A rejected origin must not become a 500: respond without CORS
            // headers so the browser blocks the response itself.
            callback(null, allowedOrigins.has(origin));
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

app.use('/api/ai-assistant', aiAssistantRoutes);
app.use('/api/ai/flashcards', flashcardRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api', videoRoutes);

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
