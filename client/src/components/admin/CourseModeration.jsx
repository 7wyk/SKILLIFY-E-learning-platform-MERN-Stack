import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FaEye, FaEyeSlash, FaTrash } from 'react-icons/fa';

const CourseModeration = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');

    useEffect(() => {
        fetchCourses();
    }, [page, statusFilter]);

    const fetchCourses = async () => {
        try {
            setLoading(true);
            const response = await api.get('/admin/courses', {
                params: { page, limit: 10, status: statusFilter }
            });
            setCourses(response.data.data.courses);
            setTotalPages(response.data.data.totalPages);
        } catch (error) {
            console.error('Fetch courses error:', error);
            toast.error('Failed to fetch courses');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (courseId, currentStatus) => {
        const newStatus = currentStatus === 'published' ? 'draft' : 'published';
        // Admin unpublish acts as moderation "takedown"
        if (newStatus === 'draft' && !window.confirm('Unpublish this course? It will be hidden from students.')) return;

        try {
            await api.put(`/admin/courses/${courseId}/unpublish`, { status: newStatus });
            toast.success(`Course ${newStatus === 'draft' ? 'unpublished' : 're-published'}`);
            fetchCourses();
        } catch (error) {
            toast.error('Status update failed');
        }
    };

    const handleDelete = async (courseId) => {
        if (!window.confirm('PERMANENTLY DELETE this course? This cannot be undone.')) return;
        try {
            await api.delete(`/admin/courses/${courseId}`);
            toast.success('Course deleted');
            fetchCourses();
        } catch (error) {
            toast.error('Deletion failed');
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Course Moderation</h2>
                <select
                    className="border rounded-lg px-4 py-2"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="">All Status</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft/Hidden</option>
                </select>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Instructor</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan="4" className="text-center py-4">Loading...</td></tr>
                        ) : courses.map((course) => (
                            <tr key={course._id}>
                                <td className="px-6 py-4">
                                    <div className="flex items-center">
                                        {course.thumbnail && (
                                            <img src={course.thumbnail} alt="" className="h-10 w-16 object-cover rounded mr-3" />
                                        )}
                                        <span className="font-medium text-gray-900">{course.title}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {course.instructor?.name || 'Unknown'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                        ${course.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                        {course.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                    <div className="flex space-x-3">
                                        <button
                                            onClick={() => handleToggleStatus(course._id, course.status)}
                                            className={`${course.status === 'published' ? 'text-orange-600' : 'text-green-600'} hover:opacity-80`}
                                            title={course.status === 'published' ? "Unpublish (Hide)" : "Publish"}
                                        >
                                            {course.status === 'published' ? <FaEyeSlash /> : <FaEye />}
                                        </button>
                                        <button
                                            onClick={() => handleDelete(course._id)}
                                            className="text-red-600 hover:text-red-900"
                                            title="Delete Course"
                                        >
                                            <FaTrash />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex justify-between items-center mt-4">
                <button
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    className="px-4 py-2 border rounded disabled:opacity-50"
                >
                    Previous
                </button>
                <span>Page {page} of {totalPages}</span>
                <button
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                    className="px-4 py-2 border rounded disabled:opacity-50"
                >
                    Next
                </button>
            </div>
        </div>
    );
};

export default CourseModeration;
