import { io } from 'socket.io-client';

class SocketService {
    socket = null;

    connect() {
        if (this.socket) return;

        const token = localStorage.getItem('accessToken');
        if (!token) return;

        const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL;

        this.socket = io(socketUrl, {
            auth: {
                token,
            },
        });

        this.socket.on('connect', () => {
            console.log('Socket connected:', this.socket.id);
        });

        this.socket.on('disconnect', () => {
            console.log('Socket disconnected');
        });

        this.socket.on('connect_error', (err) => {
            console.error('Socket connection error:', err);
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    joinCourse(courseId) {
        if (this.socket) {
            this.socket.emit('join:course', courseId);
        }
    }

    leaveCourse(courseId) {
        if (this.socket) {
            this.socket.emit('leave:course', courseId);
        }
    }

    on(event, callback) {
        if (this.socket) {
            this.socket.on(event, callback);
        }
    }

    off(event, callback) {
        if (this.socket) {
            this.socket.off(event, callback);
        }
    }

    emit(event, data) {
        if (this.socket) {
            this.socket.emit(event, data);
        }
    }
}

export const socketService = new SocketService();
