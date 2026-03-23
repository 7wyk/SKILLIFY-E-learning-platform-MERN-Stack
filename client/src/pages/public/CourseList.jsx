import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { FaSearch, FaSpinner } from 'react-icons/fa';

const CourseList = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const res = await api.get('/courses');
                if (res.data.success) {
                    setCourses(res.data.data);
                }
            } catch (error) {
                console.error('Error fetching courses:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchCourses();
    }, []);

    const filteredCourses = courses.filter(course =>
        (course.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (course.category || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <FaSpinner className="animate-spin text-4xl text-primary" />
            </div>
        );
    }

    return (
        <div className="container-custom py-12">
            <div className="flex flex-col md:flex-row justify-between items-center mb-12">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Explore Courses</h1>
                    <p className="text-gray-600 mt-2">Discover new skills and advance your career.</p>
                </div>

                {/* Search Bar */}
                <div className="mt-4 md:mt-0 relative w-full md:w-96">
                    <input
                        type="text"
                        placeholder="Search courses..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input pl-10 w-full"
                    />
                    <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
            </div>

            {/* Course Grid */}
            {filteredCourses.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    No courses found matching your search.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredCourses.map((course) => (
                        <div key={course._id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col h-full">
                            <div className="h-48 bg-gray-200">
                                <img
                                    src={course.thumbnail}
                                    alt={course.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="p-6 flex-grow flex flex-col">
                                <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
                                    <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-semibold">
                                        {course.category}
                                    </span>
                                    <span>{course.level}</span>
                                </div>
                                <h3 className="font-bold text-lg text-gray-800 mb-2 line-clamp-2">
                                    {course.title}
                                </h3>
                                <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-grow">
                                    {course.shortDescription || course.description}
                                </p>

                                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                                    <span className="font-semibold text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                                        Free
                                    </span>
                                    <Link
                                        to={`/course/${course._id}`}
                                        className="btn btn-outline btn-sm"
                                    >
                                        View Details
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CourseList;
