import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaVideo, FaTrash, FaEdit, FaSave, FaPlay } from 'react-icons/fa';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';
import api from '../../services/api';
import { toast } from 'react-hot-toast';
import LessonPlayer from '../../components/common/LessonPlayer';
import QuizList from './QuizList';
import FlashcardGenerator from '../../components/instructor/FlashcardGenerator';

const ManageCourse = () => {
    const { courseId } = useParams();
    const navigate = useNavigate();
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showAddLesson, setShowAddLesson] = useState(false);

    // Player State
    const [playingLessonId, setPlayingLessonId] = useState(null);

    // Add Lesson Form State
    const [lessonForm, setLessonForm] = useState({
        title: '',
        description: '',
        duration: '',
        order: '',
        isFree: false
    });
    const [videoFile, setVideoFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    // Edit Course State
    const [showEditCourse, setShowEditCourse] = useState(false);
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [editCourseForm, setEditCourseForm] = useState({
        title: '',
        description: '',
        category: '',
        level: '',
        language: '',
        status: ''
    });

    useEffect(() => {
        fetchCourse();
    }, [courseId]);

    const fetchCourse = async () => {
        try {
            const response = await api.get(`/courses/${courseId}`);
            setCourse(response.data.data);
            // Set next order
            setLessonForm(prev => ({
                ...prev,
                order: (response.data.data.lessons?.length || 0) + 1
            }));
            // Init edit form
            setEditCourseForm({
                title: response.data.data.title,
                description: response.data.data.description,
                category: response.data.data.category,
                level: response.data.data.level,
                language: response.data.data.language,
                status: response.data.data.status
            });
        } catch (error) {
            console.error('Failed to fetch course:', error);
            toast.error('Failed to load course details');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteCourse = async () => {
        if (!window.confirm('Are you sure you want to delete this course? This action cannot be undone and will delete all lessons and quizzes.')) return;

        try {
            await api.delete(
                `/courses/${courseId}`,
                { withCredentials: true }
            );
            toast.success('Course deleted successfully');
            navigate('/instructor/dashboard');
        } catch (error) {
            console.error('Delete course error:', error);
            toast.error('Failed to delete course');
        }
    };

    const handleEditCourseChange = (e) => {
        const { name, value } = e.target;
        setEditCourseForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleThumbnailChange = (e) => {
        if (e.target.files[0]) {
            setThumbnailFile(e.target.files[0]);
        }
    };

    const handleUpdateCourse = async (e) => {
        e.preventDefault();
        setUploading(true);
        const toastId = toast.loading('Updating course...');

        try {
            // 1. Update Details
            await api.put(
                `/courses/${courseId}`,
                editCourseForm,
                { withCredentials: true }
            );

            // 2. Upload Thumbnail (if selected)
            if (thumbnailFile) {
                const formData = new FormData();
                formData.append('thumbnail', thumbnailFile);
                await api.post(
                    `/courses/${courseId}/thumbnail`,
                    formData,
                    {
                        headers: { 'Content-Type': 'multipart/form-data' },
                        withCredentials: true
                    }
                );
            }

            toast.success('Course updated successfully', { id: toastId });
            setShowEditCourse(false);
            setThumbnailFile(null);
            fetchCourse();
        } catch (error) {
            console.error('Update course error:', error);
            toast.error('Failed to update course', { id: toastId });
        } finally {
            setUploading(false);
        }
    };

    const handleLessonChange = (e) => {
        const { name, value, type, checked } = e.target;
        setLessonForm(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleFileChange = (e) => {
        if (e.target.files[0]) {
            setVideoFile(e.target.files[0]);
        }
    };

    const handleDeleteLesson = async (lessonId) => {
        if (!window.confirm('Are you sure you want to delete this lesson?')) return;

        try {
            await api.delete(
                `/lessons/${lessonId}`,
                { withCredentials: true }
            );
            toast.success('Lesson deleted successfully');
            fetchCourse();
        } catch (error) {
            console.error('Delete lesson error:', error);
            toast.error('Failed to delete lesson');
        }
    };

    const handlePublishCourse = async () => {
        try {
            await api.put(
                `/courses/${courseId}`,
                { status: 'published' },
                { withCredentials: true }
            );
            toast.success('Course published successfully');
            fetchCourse();
        } catch (error) {
            console.error('Publish course error:', error);
            toast.error(error.response?.data?.message || 'Failed to publish course');
        }
    };

    // State for editing
    const [editingLessonId, setEditingLessonId] = useState(null);

    const handleEditLesson = (lesson) => {
        setLessonForm({
            title: lesson.title,
            description: lesson.description || '',
            duration: lesson.duration || '',
            order: lesson.order,
            isFree: lesson.isFree || false
        });
        setEditingLessonId(lesson._id);
        setShowAddLesson(true);
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setShowAddLesson(false);
        setEditingLessonId(null);
        setLessonForm({
            title: '',
            description: '',
            duration: '',
            order: '',
            isFree: false
        });
        setVideoFile(null);
    };

    const handleSaveLesson = async (e) => {
        e.preventDefault();

        // Validation for Create Mode
        if (!editingLessonId && !videoFile) {
            toast.error('Please select a video file for new lessons');
            return;
        }

        setUploading(true);
        const toastId = toast.loading(editingLessonId ? 'Updating lesson...' : 'Creating lesson and uploading video...');

        try {
            if (editingLessonId) {
                // UPDATE EXISTING LESSON

                // 1. Update Metadata
                await api.put(
                    `/lessons/${editingLessonId}`,
                    {
                        title: lessonForm.title,
                        description: lessonForm.description,
                        order: lessonForm.order,
                        isFree: lessonForm.isFree,
                    },
                    { withCredentials: true }
                );

                // 2. Upload New Video (if selected)
                if (videoFile) {
                    const formData = new FormData();
                    formData.append('video', videoFile);
                    await api.post(
                        `/lessons/${editingLessonId}/video`,
                        formData,
                        {
                            headers: { 'Content-Type': 'multipart/form-data' },
                            withCredentials: true,
                        }
                    );
                }

                toast.success('Lesson updated successfully!', { id: toastId });
            } else {
                // CREATE NEW LESSON

                // 1. Create Metadata
                const lessonResponse = await api.post(
                    `/lessons`,
                    {
                        courseId,
                        title: lessonForm.title,
                        description: lessonForm.description,
                        order: lessonForm.order,
                        isFree: lessonForm.isFree,
                    },
                    { withCredentials: true }
                );

                if (!lessonResponse.data.success) {
                    throw new Error('Failed to create lesson');
                }

                const lessonId = lessonResponse.data.data._id;

                // 2. Upload Video
                const formData = new FormData();
                formData.append('video', videoFile);

                await api.post(
                    `/lessons/${lessonId}/video`,
                    formData,
                    {
                        headers: { 'Content-Type': 'multipart/form-data' },
                        withCredentials: true,
                    }
                );

                toast.success('Lesson created successfully!', { id: toastId });
            }

            // Reset Form
            handleCancelEdit();
            fetchCourse(); // Refresh list

        } catch (error) {
            console.error('Save lesson error:', error);
            toast.error(error.message || 'Failed to save lesson', { id: toastId });
        } finally {
            setUploading(false);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!course) return <div>Course not found</div>;

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            {/* Player Modal */}
            {playingLessonId && (
                <LessonPlayer
                    lessonId={playingLessonId}
                    onClose={() => setPlayingLessonId(null)}
                />
            )}

            {/* Header */}
            <div className="flex justify-between items-center">
                <div className="flex items-center space-x-4">
                    <Button variant="ghost" onClick={() => navigate('/instructor/dashboard')}>
                        <FaArrowLeft />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">{course.title}</h1>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${course.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                            {course.status.toUpperCase()}
                        </span>
                    </div>
                </div>
                <div className="space-x-4">
                    <Button variant="outline" onClick={() => setShowEditCourse(true)}>Edit Details</Button>
                    <Button variant="outline" className="text-red-500 hover:bg-red-50" onClick={handleDeleteCourse}>
                        <FaTrash className="mr-2" /> Delete Course
                    </Button>
                    {course.status !== 'published' && (
                        <Button variant="primary" onClick={handlePublishCourse}>Publish Course</Button>
                    )}
                </div>
            </div>

            {/* Edit Course Modal */}
            {showEditCourse && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold">Edit Course Details</h2>
                            <button onClick={() => setShowEditCourse(false)} className="text-gray-500 hover:text-gray-700">
                                &times;
                            </button>
                        </div>
                        <form onSubmit={handleUpdateCourse} className="space-y-4">
                            <Input
                                label="Course Title"
                                name="title"
                                value={editCourseForm.title}
                                onChange={handleEditCourseChange}
                                required
                            />
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                                <textarea
                                    name="description"
                                    value={editCourseForm.description}
                                    onChange={handleEditCourseChange}
                                    className="input"
                                    rows="4"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
                                    <select
                                        name="category"
                                        value={editCourseForm.category}
                                        onChange={handleEditCourseChange}
                                        className="input"
                                    >
                                        <option value="Web Development">Web Development</option>
                                        <option value="Mobile Development">Mobile Development</option>
                                        <option value="Data Science">Data Science</option>
                                        <option value="Machine Learning">Machine Learning</option>
                                        <option value="Design">Design</option>
                                        <option value="Business">Business</option>
                                        <option value="Marketing">Marketing</option>
                                        <option value="Photography">Photography</option>
                                        <option value="Music">Music</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Level</label>
                                    <select
                                        name="level"
                                        value={editCourseForm.level}
                                        onChange={handleEditCourseChange}
                                        className="input"
                                    >
                                        <option value="Beginner">Beginner</option>
                                        <option value="Intermediate">Intermediate</option>
                                        <option value="Advanced">Advanced</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Current Thumbnail</label>
                                <img src={course.thumbnail} alt="Thumbnail" className="w-full h-48 object-cover rounded mb-4" />

                                <label className="block text-sm font-semibold text-gray-700 mb-2">Change Thumbnail</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleThumbnailChange}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-black hover:file:bg-primary-600 cursor-pointer"
                                />
                                <p className="text-xs text-gray-500 mt-1">Recommended size: 800x450 (16:9)</p>
                            </div>

                            <div className="flex justify-end space-x-4 pt-4 border-t">
                                <Button type="button" variant="ghost" onClick={() => setShowEditCourse(false)}>Cancel</Button>
                                <Button type="submit" variant="primary" loading={uploading}>
                                    <FaSave className="mr-2" /> Save Changes
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content: Lessons */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold">Course Content</h2>
                        <Button onClick={() => setShowAddLesson(!showAddLesson)}>
                            <FaPlus className="mr-2" /> Add Lesson
                        </Button>
                    </div>

                    {/* Add/Edit Lesson Form */}
                    {showAddLesson && (
                        <Card className="p-6 border-2 border-primary border-opacity-20">
                            <h3 className="text-lg font-bold mb-4">{editingLessonId ? 'Edit Lesson' : 'Add New Lesson'}</h3>
                            <form onSubmit={handleSaveLesson} className="space-y-4">
                                <Input
                                    label="Lesson Title"
                                    name="title"
                                    value={lessonForm.title}
                                    onChange={handleLessonChange}
                                    required
                                />

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                                    <textarea
                                        name="description"
                                        value={lessonForm.description}
                                        onChange={handleLessonChange}
                                        className="input"
                                        rows="3"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <Input
                                        label="Duration (seconds)"
                                        type="number"
                                        name="duration"
                                        value={lessonForm.duration}
                                        onChange={handleLessonChange}
                                        placeholder="Auto-calculated from video if empty"
                                        disabled={!videoFile && !editingLessonId} // Only editable if uploading new or already exists (though backend calcs it)
                                    />
                                    <Input
                                        label="Order"
                                        type="number"
                                        name="order"
                                        value={lessonForm.order}
                                        onChange={handleLessonChange}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        {editingLessonId ? 'Replace Video File (Optional)' : 'Video File'}
                                    </label>
                                    <input
                                        type="file"
                                        accept="video/*"
                                        onChange={handleFileChange}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-black hover:file:bg-primary-600 cursor-pointer"
                                        required={!editingLessonId}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Supported formats: MP4, WebM (Max 100MB)</p>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <input
                                        type="checkbox"
                                        name="isFree"
                                        checked={lessonForm.isFree}
                                        onChange={handleLessonChange}
                                        id="isFree"
                                        className="rounded text-primary focus:ring-primary"
                                    />
                                    <label htmlFor="isFree" className="text-sm text-gray-700">Allow free preview</label>
                                </div>

                                <div className="flex justify-end space-x-4">
                                    <Button type="button" variant="ghost" onClick={handleCancelEdit}>Cancel</Button>
                                    <Button type="submit" variant="primary" loading={uploading}>
                                        <FaVideo className="mr-2" />
                                        {editingLessonId ? 'Update Lesson' : 'Upload & Create'}
                                    </Button>
                                </div>
                            </form>
                        </Card>
                    )}

                    {/* Lesson List */}
                    <div className="space-y-4">
                        {course.lessons && course.lessons.length > 0 ? (
                            course.lessons.map((lesson) => (
                                <Card key={lesson._id} className="p-4 hover:shadow-md transition-shadow group">
                                    <div className="flex justify-between items-center">
                                        <div
                                            className="flex items-center space-x-4 cursor-pointer flex-1"
                                            onClick={() => setPlayingLessonId(lesson._id)}
                                        >
                                            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-500 group-hover:bg-primary group-hover:text-black transition-colors">
                                                <FaPlay className="text-sm ml-1" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold">{lesson.title}</h4>
                                                <div className="flex items-center space-x-4 text-sm text-gray-500">
                                                    <span>{Math.floor(lesson.duration / 60)}:{(lesson.duration % 60).toString().padStart(2, '0')} mins</span>
                                                    {lesson.isFree && <span className="text-green-600 font-semibold">Free Preview</span>}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex space-x-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEditLesson(lesson);
                                                }}
                                            >
                                                <FaEdit />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-red-500 hover:bg-red-50"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteLesson(lesson._id);
                                                }}
                                            >
                                                <FaTrash />
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            ))
                        ) : (
                            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                                <p className="text-gray-500">No lessons yet. Add your first lesson above!</p>
                            </div>
                        )}
                    </div>

                    {/* QUIZZES SECTION (Below Lessons) */}
                    <div className="pt-8 border-t border-gray-200">
                        <QuizList courseId={courseId} />
                    </div>

                    {/* AI FLASHCARDS SECTION */}
                    {course.lessons && course.lessons.length > 0 && (
                        <div className="pt-8 border-t border-gray-200">
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                🃏 AI Flashcard Generator
                            </h2>
                            <p className="text-sm text-gray-500 mb-6">Select a lesson to generate AI revision flashcards.</p>
                            <div className="space-y-6">
                                {course.lessons.map((lesson) => (
                                    <details key={lesson._id} className="border border-gray-200 rounded-lg overflow-hidden">
                                        <summary className="px-4 py-3 bg-gray-50 font-medium cursor-pointer hover:bg-gray-100 transition">
                                            {lesson.title}
                                        </summary>
                                        <div className="p-4">
                                            <FlashcardGenerator lessonId={lesson._id} lessonTitle={lesson.title} />
                                        </div>
                                    </details>
                                ))}
                            </div>
                        </div>
                    )}

                </div>

                {/* Sidebar: Course Stats */}
                <div className="space-y-6">
                    <Card className="p-6">
                        <h3 className="font-bold mb-4">Course Status</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Students</span>
                                <span className="font-bold">{course.enrollmentCount}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Rating</span>
                                <span className="font-bold">{course.rating?.average || 0} / 5.0</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-600">Total Duration</span>
                                <span className="font-bold">{course.totalDuration || 0} mins</span>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default ManageCourse;
