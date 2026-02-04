import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FaCheck, FaTimes } from 'react-icons/fa';

const InstructorApprovals = () => {
    const [instructors, setInstructors] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPending();
    }, []);

    const fetchPending = async () => {
        try {
            setLoading(true);
            const response = await api.get('/admin/instructors/pending');
            setInstructors(response.data.data.instructors);
        } catch (error) {
            console.error('Fetch pending instructors error:', error);
            // toast.error('Failed to fetch pending applications'); // Fail silently if empty or error
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id) => {
        try {
            await api.post(`/admin/instructors/${id}/approve`);
            toast.success('Instructor approved');
            setInstructors(prev => prev.filter(i => i._id !== id));
        } catch (error) {
            toast.error('Approval failed');
        }
    };

    const handleReject = async (id) => {
        if (!window.confirm('Reject this application? User will revert to Student.')) return;
        try {
            await api.post(`/admin/instructors/${id}/reject`, { reason: 'Admin rejected' });
            toast.success('Application rejected');
            setInstructors(prev => prev.filter(i => i._id !== id));
        } catch (error) {
            toast.error('Rejection failed');
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h2 className="text-2xl font-bold mb-6">Pending Instructor Approvals</h2>

            {loading ? (
                <div className="text-center py-8">Loading...</div>
            ) : instructors.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                    <p>No pending instructor applications.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {instructors.map((instructor) => (
                        <div key={instructor._id} className="flex flex-col md:flex-row justify-between items-center p-4 border rounded-lg hover:shadow-md transition-shadow">
                            <div className="flex items-center space-x-4 mb-4 md:mb-0">
                                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600">
                                    {instructor.name[0]}
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg">{instructor.name}</h3>
                                    <p className="text-gray-600">{instructor.email}</p>
                                    <p className="text-sm text-gray-400">Joined: {new Date(instructor.createdAt).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <div className="flex space-x-3">
                                <button
                                    onClick={() => handleApprove(instructor._id)}
                                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center space-x-2"
                                >
                                    <FaCheck /> <span>Approve</span>
                                </button>
                                <button
                                    onClick={() => handleReject(instructor._id)}
                                    className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 flex items-center space-x-2"
                                >
                                    <FaTimes /> <span>Reject</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default InstructorApprovals;
