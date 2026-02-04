import { Link, Outlet, useLocation } from 'react-router-dom';
import { FaChalkboardTeacher, FaPlusCircle, FaChartLine, FaCog, FaSignOutAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';

const InstructorLayout = () => {
    const { pathname } = useLocation();
    const { logout } = useAuth();

    const menuItems = [
        {
            name: 'Dashboard',
            path: '/instructor/dashboard',
            icon: FaChalkboardTeacher,
        },
        {
            name: 'Create Course',
            path: '/instructor/create-course',
            icon: FaPlusCircle,
        },
        {
            name: 'Analytics',
            path: '/instructor/analytics',
            icon: FaChartLine,
        },
        {
            name: 'Settings',
            path: '/instructor/settings',
            icon: FaCog,
        },
    ];

    return (
        <div className="flex h-screen bg-gray-50 pt-16">
            {/* Sidebar */}
            <aside className="w-64 bg-white shadow-md border-r border-gray-200 hidden md:flex flex-col">
                <div className="p-6">
                    <h2 className="text-sm uppercase text-gray-500 font-bold tracking-wider">Instructor Portal</h2>
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.path;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive
                                        ? 'bg-primary text-black font-semibold'
                                        : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                <Icon className={isActive ? 'text-black' : 'text-gray-500'} />
                                <span>{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-200">
                    <button
                        onClick={logout}
                        className="flex items-center space-x-3 px-4 py-3 w-full text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <FaSignOutAlt />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto p-8">
                <Outlet />
            </main>
        </div>
    );
};

export default InstructorLayout;
