import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();

    const getDashboardLink = () => {
        if (!user) return '/';
        switch (user.role) {
            case 'admin':
                return '/admin/dashboard';
            case 'instructor':
                return '/instructor/dashboard';
            case 'student':
                return '/student/dashboard';
            default:
                return '/';
        }
    };

    return (
        <nav className="bg-white shadow-sm sticky top-0 z-50">
            <div className="container-custom">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/" className="flex items-center space-x-2">
                        <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center">
                            <span className="text-primary font-bold text-xl">S</span>
                        </div>
                        <span className="text-2xl font-display font-bold">Skillify</span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center space-x-8">
                        <Link to="/courses" className="text-gray-700 hover:text-primary transition-colors font-medium">
                            Courses
                        </Link>
                        {user?.role === 'student' && (
                            <Link to="/student/my-courses" className="text-gray-700 hover:text-primary transition-colors font-medium">
                                My Courses
                            </Link>
                        )}
                        <Link to="/about" className="text-gray-700 hover:text-primary transition-colors font-medium">
                            About
                        </Link>
                        <Link to="/contact" className="text-gray-700 hover:text-primary transition-colors font-medium">
                            Contact
                        </Link>
                    </div>

                    {/* Auth Buttons */}
                    <div className="flex items-center space-x-4">
                        {isAuthenticated ? (
                            <>
                                <Link to={getDashboardLink()}>
                                    <Button variant="outline" size="sm">
                                        Dashboard
                                    </Button>
                                </Link>
                                <Button variant="primary" size="sm" onClick={logout}>
                                    Logout
                                </Button>
                            </>
                        ) : (
                            <>
                                <Link to="/login">
                                    <Button variant="outline" size="sm">
                                        Login
                                    </Button>
                                </Link>
                                <Link to="/signup">
                                    <Button variant="primary" size="sm">
                                        Sign Up
                                    </Button>
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
