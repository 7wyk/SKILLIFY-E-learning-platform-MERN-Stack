import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { socketService } from '../../services/socket';
import api from '../../services/api';
import { FaBook, FaGraduationCap, FaClock, FaFire, FaBullhorn } from 'react-icons/fa';
import toast from 'react-hot-toast';

const StudentDashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [realtimeAnnouncement, setRealtimeAnnouncement] = useState(null);

    useEffect(() => {
        fetchStats();
        setupSocket();

        return () => {
            // Cleanup: Leave course rooms if we joined them?
            // Ideally we join all enrolled course rooms on mount
            if (user?.enrolledCourses) {
                user.enrolledCourses.forEach(c => socketService.leaveCourse(c._id || c));
            }
        };
    }, []);

    const fetchStats = async () => {
        try {
            const response = await api.get('/analytics/student/overview');
            setStats(response.data.data);
        } catch (error) {
            console.error('Failed to fetch dashboard stats', error);
        } finally {
            setLoading(false);
        }
    };

    const setupSocket = () => {
        socketService.connect();

        // Join rooms for all enrolled courses
        if (user?.enrolledCourses) {
            user.enrolledCourses.forEach(course => {
                const courseId = typeof course === 'string' ? course : course._id;
                socketService.joinCourse(courseId);
            });
        }

        // Listen for announcements
        socketService.on('announcement:new', (announcement) => {
            setRealtimeAnnouncement(announcement);
            toast.custom((t) => (
                <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
                    <div className="flex-1 w-0 p-4">
                        <div className="flex items-start">
                            <div className="flex-shrink-0 pt-0.5">
                                <FaBullhorn className="h-10 w-10 text-primary-500 rounded-full" />
                            </div>
                            <div className="ml-3 flex-1">
                                <p className="text-sm font-medium text-gray-900">New Announcement</p>
                                <p className="mt-1 text-sm text-gray-500">{announcement.title}</p>
                            </div>
                        </div>
                    </div>
                </div>
            ));
        });
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="container-custom py-12">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">Hello, {user?.name.split(' ')[0]}!</h1>
                <p className="text-gray-600 mt-2">Welcome back to your learning dashboard.</p>
            </div>

            {realtimeAnnouncement && (
                <div className="mb-8 bg-blue-50 border-l-4 border-blue-500 p-4 rounded shadow-sm flex justify-between items-center">
                    <div>
                        <span className="font-bold text-blue-700 block">New Announcement!</span>
                        <span className="text-blue-600">{realtimeAnnouncement.title}</span>
                    </div>
                </div>
            )}

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
                    <div className="p-4 bg-primary/10 rounded-full text-primary mr-4">
                        <FaBook size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Enrolled</h3>
                        <p className="text-gray-500">{stats?.enrolledCourses || 0} courses</p>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
                    <div className="p-4 bg-green-100 rounded-full text-green-600 mr-4">
                        <FaGraduationCap size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Completed</h3>
                        <p className="text-gray-500">{stats?.completedCourses || 0} courses</p>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
                    <div className="p-4 bg-blue-100 rounded-full text-blue-600 mr-4">
                        <FaClock size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Hours</h3>
                        <p className="text-gray-500">{Math.round((stats?.totalLearningTime || 0) / 60)} hours</p>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-center">
                    <div className="p-4 bg-orange-100 rounded-full text-orange-600 mr-4">
                        <FaFire size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Streak</h3>
                        <p className="text-gray-500">{stats?.learningStreak || 0} days</p>
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <h2 className="text-xl font-bold text-gray-800 mb-6">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                <Link
                    to="/student/my-courses"
                    className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
                >
                    <h3 className="font-bold text-gray-800 group-hover:text-primary mb-2">My Courses</h3>
                    <p className="text-sm text-gray-500">Continue learning where you left off</p>
                </Link>

                <Link
                    to="/courses"
                    className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
                >
                    <h3 className="font-bold text-gray-800 group-hover:text-primary mb-2">Browse Courses</h3>
                    <p className="text-sm text-gray-500">Find new skills to master</p>
                </Link>
            </div>

            {/* Recent Activity */}
            {stats?.recentActivity?.length > 0 && (
                <div>
                    <h2 className="text-xl font-bold text-gray-800 mb-6">Recent Activity</h2>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
                        {stats.recentActivity.map((activity, idx) => (
                            <div key={idx} className="flex justify-between items-center border-b last:border-0 py-4">
                                <div>
                                    <p className="font-bold text-gray-800">{activity.course}</p>
                                    <p className="text-xs text-gray-500">{new Date(activity.lastAccessed).toLocaleDateString()}</p>
                                </div>
                                <span className="text-primary font-medium">{activity.progress}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentDashboard;
