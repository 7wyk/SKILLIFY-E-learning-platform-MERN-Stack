import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { FaUserGraduate, FaDollarSign, FaChalkboardTeacher, FaChartLine } from 'react-icons/fa';
import Card from '../../components/ui/Card';

const DashboardAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const res = await api.get('/analytics/instructor');
                if (res.data.success) {
                    setAnalytics(res.data.data);
                }
            } catch (error) {
                console.error('Failed to load analytics:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, []);

    if (loading) {
        return <div className="text-center py-8">Loading analytics...</div>;
    }

    if (!analytics) {
        return <div className="text-center py-8 text-gray-500">Analytics unavailable</div>;
    }

    return (
        <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card className="p-6 border-l-4 border-primary bg-white shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">Total Students</p>
                            <h3 className="text-2xl font-bold text-gray-800 mt-1">{analytics.totalStudents}</h3>
                        </div>
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                            <FaUserGraduate size={24} />
                        </div>
                    </div>
                </Card>

                <Card className="p-6 border-l-4 border-purple-500 bg-white shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">Total Courses</p>
                            <h3 className="text-2xl font-bold text-gray-800 mt-1">{analytics.totalCourses}</h3>
                        </div>
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-purple-600">
                            <FaChalkboardTeacher size={24} />
                        </div>
                    </div>
                </Card>

                <Card className="p-6 border-l-4 border-orange-500 bg-white shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">Published</p>
                            <h3 className="text-2xl font-bold text-gray-800 mt-1">{analytics.publishedCourses}</h3>
                        </div>
                        <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                            <FaChartLine size={24} />
                        </div>
                    </div>
                </Card>
            </div>

            {/* Top Courses */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="font-bold text-gray-800">Top Performing Courses</h3>
                </div>
                {analytics.topCourses?.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-600">
                            <thead className="bg-gray-50 text-gray-700 uppercase font-semibold">
                                <tr>
                                    <th className="px-6 py-4">Title</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-center">Students</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {analytics.topCourses.map((course) => (
                                    <tr key={course._id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 font-medium text-gray-900">{course.title}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${course.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {course.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">{course.enrollmentCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-8 text-center text-gray-500">
                        No course data available yet.
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardAnalytics;
