import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaPlus, FaBook, FaBullhorn, FaComments } from 'react-icons/fa';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardAnalytics from './DashboardAnalytics';

const InstructorDashboard = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const response = await api.get('/courses/my-courses');
                setCourses(response.data.data);
            } catch (error) {
                console.error('Failed to fetch courses:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchCourses();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Welcome back, {user?.name.split(' ')[0]}!</h1>
                    <p className="text-gray-600 mt-2">Here's what's happening with your courses.</p>
                </div>
                <Link to="/instructor/create-course">
                    <Button variant="primary" className="flex items-center space-x-2">
                        <FaPlus />
                        <span>Create New Course</span>
                    </Button>
                </Link>
            </div>

            {/* Analytics Section */}
            <DashboardAnalytics />

            {/* Quick Actions for Communication */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Placeholder for future dedicated management pages if needed, 
                    for now these actions are done PER course, so we guide them there. */}
            </div>

            {/* My Courses */}
            <div>
                <h2 className="text-2xl font-bold mb-6">My Courses</h2>
                {courses.length === 0 ? (
                    <Card className="p-12 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                                <FaBook className="text-4xl text-gray-400" />
                            </div>
                            <h3 className="text-xl font-bold">No Courses Yet</h3>
                            <p className="text-gray-600 max-w-md mx-auto">
                                Start sharing your knowledge by creating your first course.
                            </p>
                            <Link to="/instructor/create-course">
                                <Button variant="primary">Create Course</Button>
                            </Link>
                        </div>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {courses.map((course) => (
                            <Card key={course._id} className="overflow-hidden hover:shadow-lg transition-shadow flex flex-col h-full">
                                <img
                                    src={course.thumbnail}
                                    alt={course.title}
                                    className="w-full h-48 object-cover"
                                />
                                <div className="p-6 flex flex-col flex-grow">
                                    <div className="flex justify-between items-start mb-4">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${course.status === 'published'
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-yellow-100 text-yellow-700'
                                                }`}
                                        >
                                            {course.status.charAt(0).toUpperCase() + course.status.slice(1)}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-bold mb-2 line-clamp-1">{course.title}</h3>
                                    <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-grow">
                                        {course.shortDescription || course.description}
                                    </p>
                                    <div className="flex justify-between items-center text-sm text-gray-500 mb-6">
                                        <span>{course.enrollmentCount || 0} Students</span>
                                        <span>{course.lessons?.length || 0} Lessons</span>
                                    </div>
                                    <Link to={`/instructor/course/${course._id}`} className="mt-auto">
                                        <Button variant="outline" className="w-full">
                                            Manage Course
                                        </Button>
                                    </Link>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default InstructorDashboard;
