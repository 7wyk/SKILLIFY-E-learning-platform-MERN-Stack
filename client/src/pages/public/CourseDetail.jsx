import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FaPlay, FaCheck, FaUser, FaClock, FaBookOpen, FaLock } from 'react-icons/fa';
import toast from 'react-hot-toast';
import LessonPlayer from '../../components/common/LessonPlayer';

const CourseDetail = () => {
    const { courseId } = useParams();
    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);
    const [isEnrolled, setIsEnrolled] = useState(false);
    const [selectedLessonId, setSelectedLessonId] = useState(null);
    // Progress state
    const [progress, setProgress] = useState({
        completedLessons: [],
        quizScores: [],
        completionPercentage: 0
    });

    useEffect(() => {
        window.scrollTo(0, 0);
        const fetchCourse = async () => {
            try {
                const res = await api.get(`/courses/${courseId}`);
                if (res.data.success) {
                    setCourse(res.data.data);
                }
            } catch (error) {
                console.error('Error fetching course:', error);
                toast.error('Failed to load course details');
            } finally {
                setLoading(false);
            }
        };

        fetchCourse();
    }, [courseId]);

    useEffect(() => {
        if (user && course) {
            // Check if user is already enrolled
            const enrolled = (user.enrolledCourses || []).some(
                c => (typeof c === 'string' ? c === course._id : c._id === course._id)
            );
            setIsEnrolled(enrolled);

            if (enrolled) {
                fetchProgress();
            }
        }
    }, [user, course]);

    const fetchProgress = async () => {
        try {
            const res = await api.get(`/progress/${courseId}`);
            if (res.data.success) {
                setProgress(res.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch progress:', error);
        }
    };

    const handleEnroll = async () => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }

        setEnrolling(true);
        try {
            const res = await api.post(`/courses/${courseId}/enroll`);
            if (res.data.success) {
                toast.success('Successfully enrolled!');
                setIsEnrolled(true);
                // fetch progress (initially empty)
                fetchProgress();
            }
        } catch (error) {
            console.error('Enrollment error:', error);
            const msg = error.response?.data?.message || 'Failed to enroll';
            if (msg.includes('Already enrolled')) {
                setIsEnrolled(true);
                fetchProgress();
            } else {
                toast.error(msg);
            }
        } finally {
            setEnrolling(false);
        }
    };

    const handleLessonClick = (lesson) => {
        if (!isEnrolled) {
            toast('Enroll in the course to watch lessons', { icon: '🔒' });
            return;
        }
        setSelectedLessonId(lesson._id);
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    }

    if (!course) {
        return <div className="container-custom py-12">Course not found</div>;
    }

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header / Hero */}
            <div className="bg-gray-900 text-white py-12 lg:py-20">
                <div className="container-custom">
                    <div className="flex flex-col lg:flex-row gap-12">
                        <div className="lg:w-2/3">
                            <div className="text-primary font-semibold mb-4">{course.category}</div>
                            <h1 className="text-3xl lg:text-4xl font-bold mb-4">{course.title}</h1>
                            <p className="text-xl text-gray-300 mb-6">{course.shortDescription}</p>

                            <div className="flex flex-wrap gap-6 text-sm text-gray-300 mb-8">
                                <div className="flex items-center">
                                    <FaUser className="mr-2" />
                                    {course.instructor?.name || 'Instructor'}
                                </div>
                                <div className="flex items-center">
                                    <FaClock className="mr-2" />
                                    {course.totalDuration ? `${Math.round(course.totalDuration / 60)}h` : 'Self-paced'}
                                </div>
                                <div className="flex items-center">
                                    <FaBookOpen className="mr-2" />
                                    {course.lessons?.length || 0} Lessons
                                </div>
                            </div>

                            {/* Progress Bar for Enrolled Students */}
                            {isEnrolled && (
                                <div className="mt-8 bg-gray-800 rounded-full h-4 w-full max-w-md overflow-hidden relative">
                                    <div
                                        className="bg-green-500 h-full transition-all duration-500 ease-out"
                                        style={{ width: `${progress.completionPercentage}%` }}
                                    ></div>
                                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white shadow-black drop-shadow-md">
                                        {progress.completionPercentage}% Complete
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="container-custom -mt-10 lg:-mt-20 pb-12 relative z-10">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Main Content */}
                    <div className="lg:w-2/3">
                        {/* About Course */}
                        <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
                            <h2 className="text-2xl font-bold mb-6">About This Course</h2>
                            <div className="prose max-w-none text-gray-600 mb-8 whitespace-pre-line">
                                {course.description}
                            </div>

                            <h2 className="text-2xl font-bold mb-6">What you'll learn</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                {course.learningOutcomes?.map((outcome, index) => (
                                    <div key={index} className="flex items-start">
                                        <FaCheck className="text-green-500 mt-1 mr-3 flex-shrink-0" />
                                        <span className="text-gray-600">{outcome}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Course Syllabus */}
                        <div className="bg-white rounded-lg shadow-sm p-8">
                            <h2 className="text-2xl font-bold mb-6">Course Syllabus</h2>
                            <div className="space-y-4">
                                {/* Lessons */}
                                {course.lessons?.length > 0 && (
                                    <>
                                        <h3 className="font-semibold text-gray-700 mb-2">Lessons</h3>
                                        {course.lessons.filter(l => l).map((lesson, index) => {
                                            const isCompleted = progress.completedLessons.some(l => (l._id || l) === lesson._id);
                                            return (
                                                <div
                                                    key={lesson._id}
                                                    className={`flex items-center p-4 rounded-lg border border-gray-100 transition-colors ${isEnrolled ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-70 cursor-not-allowed'
                                                        }`}
                                                    onClick={() => handleLessonClick(lesson)}
                                                >
                                                    <div className={`mr-4 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isCompleted ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                                                        {isCompleted ? <FaCheck size={14} /> : index + 1}
                                                    </div>
                                                    <div className="flex-grow">
                                                        <h3 className="font-medium text-gray-800">{lesson.title}</h3>
                                                        <p className="text-xs text-gray-500">Video • {Math.round(lesson.duration / 60)} minutes</p>
                                                    </div>
                                                    <div className="text-gray-400">
                                                        {isEnrolled ? (isCompleted ? <span className="text-sm font-semibold text-green-600">Completed</span> : <FaPlay size={14} />) : <FaLock size={14} />}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </>
                                )}

                                {/* Quizzes */}
                                {course.quizzes?.length > 0 && (
                                    <>
                                        <h3 className="font-semibold text-gray-700 mt-6 mb-2">Quizzes</h3>
                                        {course.quizzes.filter(q => q).map((quiz, index) => {
                                            const quizScore = progress.quizScores.find(q => (q.quiz._id || q.quiz) === quiz._id);
                                            const isPassed = quizScore?.passed;

                                            return (
                                                <Link
                                                    key={quiz._id}
                                                    to={isEnrolled ? `/course/${courseId}/quiz/${quiz._id}/take` : '#'}
                                                    className={`flex items-center p-4 rounded-lg border border-gray-100 transition-colors ${isEnrolled ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-70 cursor-not-allowed'
                                                        }`}
                                                    onClick={(e) => {
                                                        if (!isEnrolled) {
                                                            e.preventDefault();
                                                            toast('Enroll to take the quiz', { icon: '🔒' });
                                                        }
                                                    }}
                                                >
                                                    <div className={`mr-4 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isPassed ? 'bg-green-100 text-green-600' : 'bg-primary/10 text-primary'}`}>
                                                        {isPassed ? <FaCheck size={14} /> : `Q${index + 1}`}
                                                    </div>
                                                    <div className="flex-grow">
                                                        <h3 className="font-medium text-gray-800">{quiz.title}</h3>
                                                        <p className="text-xs text-gray-500">{quiz.questions?.length || '?'} Questions • {quiz.passingScore}% to pass</p>
                                                        {quizScore && (
                                                            <p className={`text-xs font-bold ${isPassed ? 'text-green-600' : 'text-red-500'}`}>
                                                                Best Score: {Math.round(quizScore.percentage)}%
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="text-gray-400">
                                                        {isEnrolled ? <FaBookOpen size={14} /> : <FaLock size={14} />}
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </>
                                )}

                                {!course.lessons?.length && !course.quizzes?.length && (
                                    <p className="text-gray-500 italic">No content available yet.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar / Enrollment Card */}
                    <div className="lg:w-1/3">
                        <div className="bg-white rounded-lg shadow-lg p-6 sticky top-24">
                            <img
                                src={course.thumbnail}
                                alt={course.title}
                                className="w-full h-48 object-cover rounded-md mb-6"
                            />


                            <div className="text-2xl font-bold text-green-600 mb-6 text-center">
                                Free Course
                            </div>

                            {isEnrolled ? (
                                <button
                                    className="btn btn-outline w-full mb-4 cursor-default bg-green-50 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-600"
                                    disabled
                                >
                                    Enrolled <FaCheck className="inline ml-2" />
                                </button>
                            ) : (
                                (!user || user.role === 'student') ? (
                                    <button
                                        onClick={handleEnroll}
                                        disabled={enrolling}
                                        className="btn btn-primary w-full mb-4"
                                    >
                                        {enrolling ? 'Enrolling...' : 'Enroll for Free'}
                                    </button>
                                ) : (
                                    <>
                                        {/* Show Manage Button for Instructor/Admin */}
                                        {user && (user.role === 'admin' || (course.instructor && (course.instructor._id === user._id || course.instructor === user._id))) && (
                                            <Link
                                                to={`/instructor/course/${course._id}`}
                                                className="btn btn-primary w-full mb-4 flex items-center justify-center"
                                            >
                                                Manage Course
                                            </Link>
                                        )}
                                        <div className="text-center p-3 bg-gray-100 rounded text-gray-500 mb-4 text-sm">
                                            Instructors cannot enroll in courses
                                        </div>
                                    </>
                                )
                            )}

                        </div>
                    </div>
                </div>
            </div>

            {/* Video Player Modal */}
            {selectedLessonId && (
                <LessonPlayer
                    lessonId={selectedLessonId}
                    courseId={courseId}
                    onClose={() => setSelectedLessonId(null)}
                    onComplete={() => {
                        fetchProgress();
                        // Optional: Close player or auto-advance?
                        // setSelectedLessonId(null);
                    }}
                />
            )}
        </div>
    );
};

export default CourseDetail;
