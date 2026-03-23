import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import RoleRoute from './routes/RoleRoute';

// Instructor Pages
import InstructorLayout from './components/layout/InstructorLayout';
import InstructorDashboard from './pages/instructor/InstructorDashboard';
import CreateCourse from './pages/instructor/CreateCourse';
import ManageCourse from './pages/instructor/ManageCourse';
import QuizEditor from './pages/instructor/QuizEditor';
import AdminDashboard from './pages/admin/AdminDashboard';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import MyCourses from './pages/student/MyCourses';
import QuizPlayer from './pages/student/QuizPlayer';
import LessonPage from './pages/student/LessonPage';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import CourseList from './pages/public/CourseList';
import CourseDetail from './pages/public/CourseDetail';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';

/** Default layout: Navbar + content + Footer */
const MainLayout = () => (
    <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow">
            <Outlet />
        </main>
        <Footer />
    </div>
);

function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    {/* Full-screen lesson page — no Navbar / Footer */}
                    <Route
                        path="/course/:courseId/lesson/:lessonId"
                        element={
                            <RoleRoute allowedRoles={['student', 'instructor', 'admin']}>
                                <LessonPage />
                            </RoleRoute>
                        }
                    />

                    {/* All other pages with MainLayout */}
                    <Route element={<MainLayout />}>
                        {/* Public */}
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/courses" element={<CourseList />} />
                        <Route path="/course/:courseId" element={<CourseDetail />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />

                        {/* Student */}
                        <Route
                            path="/student/dashboard"
                            element={
                                <RoleRoute allowedRoles={['student']}>
                                    <StudentDashboard />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/student/my-courses"
                            element={
                                <RoleRoute allowedRoles={['student']}>
                                    <MyCourses />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/course/:courseId/quiz/:quizId/take"
                            element={
                                <RoleRoute allowedRoles={['student']}>
                                    <QuizPlayer />
                                </RoleRoute>
                            }
                        />

                        {/* Instructor */}
                        <Route
                            path="/instructor"
                            element={
                                <RoleRoute allowedRoles={['instructor', 'admin']}>
                                    <InstructorLayout />
                                </RoleRoute>
                            }
                        >
                            <Route path="dashboard" element={<InstructorDashboard />} />
                            <Route path="create-course" element={<CreateCourse />} />
                            <Route path="course/:courseId" element={<ManageCourse />} />
                            <Route path="course/:courseId/quiz/new" element={<QuizEditor />} />
                            <Route path="course/:courseId/quiz/:quizId" element={<QuizEditor />} />
                        </Route>

                        {/* Admin */}
                        <Route
                            path="/admin/dashboard"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <AdminDashboard />
                                </RoleRoute>
                            }
                        />
                    </Route>
                </Routes>
                <Toaster position="top-right" />
            </Router>
        </AuthProvider>
    );
}

export default App;
