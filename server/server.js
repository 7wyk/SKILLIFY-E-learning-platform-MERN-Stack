import mongoose from 'mongoose';

import http from 'http';
import app from './src/app.js';
import config from './src/config/config.js';
import { connectRedis } from './src/services/redis.service.js';

// Create HTTP server
const server = http.createServer(app);

import { initializeSocket } from './src/socket.js';

// Initialize Socket.IO with robust auth and handlers
const io = initializeSocket(server);

// Make io accessible to routes via app.set is not needed as we use getIO helper, 
// but we can keep it for compatibility if existing code uses it.
app.set('io', io);

// Connect to MongoDB
mongoose
    .connect(config.mongoUri)
    .then(() => {
        console.log('✅ MongoDB connected');
    })
    .catch((error) => {
        console.error('❌ MongoDB connection error:', error.message);
        console.error(
            "   Check MONGODB_URI and make sure this machine's IP is allowed in your MongoDB Atlas Network Access list."
        );
        process.exit(1);
    });

// Connect to Redis (optional - disabled for development)
// Uncomment when you have Redis running or use Redis Cloud in production
// connectRedis().catch((error) => {
//     console.warn('⚠️  Redis connection failed, continuing without cache:', error.message);
// });

// Start server
const PORT = config.port;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} in ${config.env} mode`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
    console.log(`🔌 Socket.IO ready`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
    server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => {
        mongoose.connection.close();
        process.exit(0);
    });
});

export default server;
