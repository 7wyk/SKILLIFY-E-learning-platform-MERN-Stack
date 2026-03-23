import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { FaPlay, FaSpinner, FaCheckCircle } from 'react-icons/fa';
import toast from 'react-hot-toast';

const MyCourses = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEnrolledCourses = async () => {
            try {
                // Fetch enrolled courses + progress in parallel
                const [coursesRes, progressRes] = await Promise.all([
                    api.get('/courses/enrolled'),
                    api.get('/analytics/student/progress').catch(() => ({ data: { data: [] } })),
                ]);

                const enrolledCourses = coursesRes.data.data || [];
                const progressMap = {};
                (progressRes.data.data || []).forEach((p) => {
                    progressMap[p.courseId] = p.completionPercentage;
                });

                // Merge progress percentage into each course
                const merged = enrolledCourses.map((c) => ({
                    ...c,
                    progress: progressMap[c._id] ?? 0,
                }));

                setCourses(merged);
            } catch (error) {
                console.error('Error fetching enrolled courses:', error);
                toast.error('Failed to load your courses');
            } finally {
                setLoading(false);
            }
        };

        fetchEnrolledCourses();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <FaSpinner className="animate-spin text-4xl text-primary" />
            </div>
        );
    }

    return (
        <div className="container-custom py-12">
            <h1 className="text-3xl font-bold text-gray-800 mb-8">My Courses</h1>

            {courses.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                    <h3 className="text-xl font-medium text-gray-600 mb-2">You haven&apos;t enrolled in any courses yet.</h3>
                    <p className="text-gray-500 mb-6">Start your learning journey today!</p>
                    <Link to="/courses" className="btn btn-primary">
                        Browse Courses
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {courses.map((course) => (
                        <div key={course._id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                            <div className="relative h-48 bg-gray-200">
                                <img
                                    src={course.thumbnail}
                                    alt={course.title}
                                    className="w-full h-full object-cover"
                                />
                                {course.progress === 100 && (
                                    <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                                        <FaCheckCircle size={10} /> Completed
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                    <Link
                                        to={`/course/${course._id}`}
                                        className="bg-white/90 text-primary w-12 h-12 rounded-full flex items-center justify-center shadow-lg"
                                    >
                                        <FaPlay />
                                    </Link>
                                </div>
                            </div>
                            <div className="p-6">
                                <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-semibold">
                                    {course.category}
                                </span>
                                <h3 className="font-bold text-lg text-gray-800 mt-2 mb-2 line-clamp-2">
                                    {course.title}
                                </h3>
                                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                                    {course.shortDescription || course.description}
                                </p>

                                {/* Progress Bar */}
                                <div className="mt-4">
                                    <div className="w-full bg-gray-100 rounded-full h-2 mb-1">
                                        <div
                                            className={`h-2 rounded-full transition-all duration-500 ${course.progress === 100 ? 'bg-green-500' : 'bg-primary'}`}
                                            style={{ width: `${course.progress}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between text-xs text-gray-500">
                                        <span className="font-medium">{course.progress}% Complete</span>
                                        {course.progress > 0 && course.progress < 100 && (
                                            <span>{100 - course.progress}% remaining</span>
                                        )}
                                    </div>
                                </div>

                                <Link
                                    to={`/course/${course._id}`}
                                    className="block mt-4 text-center btn btn-outline w-full"
                                >
                                    {course.progress === 100 ? 'Review Course' : course.progress > 0 ? 'Continue Learning' : 'Start Learning'}
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyCourses;
