import React from 'react';
import { FaUserGraduate, FaChalkboardTeacher, FaRupeeSign, FaBookOpen } from 'react-icons/fa';

const AdminStats = ({ stats }) => {
    if (!stats) return null;

    const cards = [
        {
            title: 'Total Users',
            value: stats.users.total,
            subValue: `+${stats.users.growth.monthly} this month`,
            icon: <FaUserGraduate />,
            color: 'bg-blue-500',
        },
        {
            title: 'Total Revenue',
            value: `₹${stats.revenue.total.toLocaleString()}`,
            subValue: `+${stats.revenue.growth}% this month`,
            icon: <FaRupeeSign />,
            color: 'bg-green-500',
        },
        {
            title: 'Published Courses',
            value: stats.courses.published,
            subValue: `${stats.courses.total} total`,
            icon: <FaBookOpen />,
            color: 'bg-purple-500',
        },
        {
            title: 'Instructors',
            value: stats.users.instructors,
            subValue: `${stats.users.students} students`,
            icon: <FaChalkboardTeacher />,
            color: 'bg-orange-500',
        },
    ];

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold mb-4">Platform Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {cards.map((card, index) => (
                    <div key={index} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-gray-500 text-sm mb-1">{card.title}</p>
                                <h3 className="text-2xl font-bold mb-1">{card.value}</h3>
                                <p className="text-xs text-green-600 font-medium">{card.subValue}</p>
                            </div>
                            <div className={`p-3 rounded-lg text-white ${card.color}`}>
                                {card.icon}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Future: Add more charts here using Recharts */}
        </div>
    );
};

export default AdminStats;
