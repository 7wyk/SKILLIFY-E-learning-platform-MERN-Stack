import React, { useState, useEffect } from 'react';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const QuizList = ({ courseId }) => {
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Since we don't have a direct "get quizzes by course" endpoint in quiz.routes,
        // we might access them via the course details or filter.
        // For now, let's assume we can fetch the course and extract quizzes 
        // OR add a route /api/courses/:id/quizzes.
        // Let's use the Course detail to get the quiz IDs, then maybe populate them?
        // Actually, Course.findById populates quizzes usually.
        // Let's check course.controller.js. It populates 'lessons' but maybe not 'quizzes'.
        // We might need to update course.controller.js or make a client-side workaround.
        // Workaround: We don't have a batch get for quizzes.
        // Let's add populate('quizzes') to getCourse in backend is best practice.
        // But for now, let's assume getCourse returns them if we update it.

        // Let's assume we update course controller to populate quizzes.
        // Or simple workaround: use the course object which might have quizzes array.

        const fetchQuizzes = async () => {
            try {
                const res = await api.get(`/courses/${courseId}`);
                if (res.data.success) {
                    const course = res.data.data;
                    // If backend populates quizzes, great.
                    // If not, we only have IDs. The current Course.js model has `quizzes` ref `Quiz`.
                    // The current `getCourse` controller populates `lessons`. We need to populate `quizzes`.
                    setQuizzes(course.quizzes || []);
                }
            } catch (error) {
                console.error('Error fetching quizzes:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchQuizzes();
    }, [courseId]);

    const handleDelete = async (quizId) => {
        if (!window.confirm('Are you sure you want to delete this quiz?')) return;

        try {
            await api.delete(`/quizzes/${quizId}`);
            setQuizzes(quizzes.filter(q => q._id !== quizId));
            toast.success('Quiz deleted successfully');
        } catch (error) {
            console.error('Delete quiz error:', error);
            toast.error('Failed to delete quiz');
        }
    };

    if (loading) return <div>Loading quizzes...</div>;

    return (
        <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">Quizzes</h2>
                <Link
                    to={`/instructor/course/${courseId}/quiz/new`} // Route we need to add
                    className="btn btn-primary btn-sm flex items-center"
                >
                    <FaPlus className="mr-2" /> Add Quiz
                </Link>
            </div>

            {quizzes.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No quizzes added yet.</p>
            ) : (
                <div className="space-y-4">
                    {quizzes.map((quiz) => (
                        <div key={quiz._id} className="flex justify-between items-center p-4 border border-gray-100 rounded-lg">
                            <div>
                                <h3 className="font-semibold text-gray-800">{quiz.title}</h3>
                                <p className="text-sm text-gray-500">{quiz.questions?.length || 0} Questions</p>
                            </div>
                            <div className="flex space-x-2">
                                <Link
                                    to={`/instructor/course/${courseId}/quiz/${quiz._id}`}
                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                                >
                                    <FaEdit />
                                </Link>
                                <button
                                    onClick={() => handleDelete(quiz._id)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                                >
                                    <FaTrash />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default QuizList;
