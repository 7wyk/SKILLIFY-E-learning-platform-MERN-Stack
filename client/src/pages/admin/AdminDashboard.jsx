import React, { useState, useEffect } from 'react';
import { FaUsers, FaChalkboardTeacher, FaBook, FaChartLine } from 'react-icons/fa';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Sub-components (defined in same file for simplicity as per instructions to not over-engineer, 
// but can be separated if preferred. I'll separate them into components/admin/ for cleanliness)
import AdminStats from '../../components/admin/AdminStats';
import UserManagement from '../../components/admin/UserManagement';
import InstructorApprovals from '../../components/admin/InstructorApprovals';
import CourseModeration from '../../components/admin/CourseModeration';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('overview');
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const response = await api.get('/admin/analytics/overview');
            setStats(response.data.data);
        } catch (error) {
            console.error('Error fetching admin stats:', error);
            toast.error('Failed to load dashboard stats');
        } finally {
            setLoading(false);
        }
    };

    const tabs = [
        { id: 'overview', label: 'Overview', icon: <FaChartLine /> },
        { id: 'users', label: 'Users', icon: <FaUsers /> },
        { id: 'instructors', label: 'Approvals', icon: <FaChalkboardTeacher /> },
        { id: 'courses', label: 'Courses', icon: <FaBook /> },
    ];

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="container-custom py-8">
            <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

            {/* Tabs */}
            <div className="flex space-x-4 mb-8 border-b overflow-x-auto">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center space-x-2 px-4 py-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id
                                ? 'border-primary text-primary font-bold'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <span>{tab.icon}</span>
                        <span>{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="min-h-[500px]">
                {activeTab === 'overview' && <AdminStats stats={stats} />}
                {activeTab === 'users' && <UserManagement />}
                {activeTab === 'instructors' && <InstructorApprovals />}
                {activeTab === 'courses' && <CourseModeration />}
            </div>
        </div>
    );
};

export default AdminDashboard;
