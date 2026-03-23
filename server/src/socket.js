import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import config from './config/config.js';
import User from './models/User.js';
import Course from './models/Course.js';

let ioInstance;

export const initializeSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: [config.clientUrl, 'http://localhost:5173', 'http://localhost:5174'].filter(Boolean),
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    ioInstance = io;

    // Authentication middleware
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

            if (!token) {
                return next(new Error('Authentication error: No token provided'));
            }

            const decoded = jwt.verify(token, config.jwt.accessSecret);
            // JWT payloads use `userId` (see User.generateTokens)
            const user = await User.findById(decoded.userId).select('-password');

            if (!user) {
                return next(new Error('User not found'));
            }

            // Attach user to socket
            socket.user = user;
            next();
        } catch (error) {
            console.error('Socket authentication error:', error.message);
            next(new Error('Authentication error'));
        }
    });

    // Connection handler
    io.on('connection', (socket) => {
        console.log(`Socket connected: ${socket.id} (User: ${socket.user.name})`);

        // Join course room
        socket.on('join:course', async (courseId) => {
            try {
                // Verify enrollment or role
                // 1. Is user instructor (owner)?
                // 2. Is user enrolled?
                // 3. Is user admin?

                // Fetch course to check instructor
                const course = await Course.findById(courseId);
                if (!course) {
                    return socket.emit('error', { message: 'Course not found' });
                }

                const isInstructor = course.instructor.toString() === socket.user._id.toString();
                const isEnrolled = socket.user.enrolledCourses.some(id => id.toString() === courseId);
                const isAdmin = socket.user.role === 'admin';

                if (isInstructor || isEnrolled || isAdmin) {
                    socket.join(`course:${courseId}`);
                    console.log(`User ${socket.user.name} joined course room: ${courseId}`);
                    socket.emit('joined:course', { courseId });
                } else {
                    socket.emit('error', { message: 'Not authorized to join this course room' });
                }
            } catch (error) {
                console.error('Join room error:', error);
                socket.emit('error', { message: 'Failed to join course room' });
            }
        });

        // Leave course room
        socket.on('leave:course', (courseId) => {
            socket.leave(`course:${courseId}`);
            console.log(`User ${socket.user.name} left course room: ${courseId}`);
        });

        // Typing indicators
        socket.on('typing:start', ({ courseId }) => {
            socket.to(`course:${courseId}`).emit('discussion:typing', {
                userId: socket.user._id,
                userName: socket.user.name,
                courseId
            });
        });

        socket.on('typing:stop', ({ courseId }) => {
            socket.to(`course:${courseId}`).emit('discussion:typing:stop', {
                userId: socket.user._id,
                courseId
            });
        });

        socket.on('disconnect', () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });

    return io;
};

// Export io helper to send events from controllers
export const getIO = () => {
    if (!ioInstance) {
        throw new Error('Socket.io not initialized');
    }
    return ioInstance;
};
