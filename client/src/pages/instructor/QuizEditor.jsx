import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FaPlus, FaTrash, FaCheckCircle, FaSave, FaArrowLeft } from 'react-icons/fa';

const QuizEditor = () => {
    const { courseId, quizId } = useParams();
    const navigate = useNavigate();
    const isEditing = !!quizId;

    const [loading, setLoading] = useState(isEditing);
    const [saving, setSaving] = useState(false);

    // Quiz State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [passingScore, setPassingScore] = useState(70);
    const [questions, setQuestions] = useState([
        {
            question: '',
            options: ['', '', '', ''],
            correctAnswer: 0,
            points: 1
        }
    ]);

    useEffect(() => {
        if (isEditing) {
            const fetchQuiz = async () => {
                try {
                    const res = await api.get(`/quizzes/${quizId}`);
                    if (res.data.success) {
                        const q = res.data.data;
                        setTitle(q.title);
                        setDescription(q.description || '');
                        setPassingScore(q.passingScore);
                        if (q.questions && q.questions.length > 0) {
                            setQuestions(q.questions);
                        }
                    }
                } catch (error) {
                    toast.error('Failed to load quiz');
                } finally {
                    setLoading(false);
                }
            };
            fetchQuiz();
        }
    }, [quizId, isEditing]);

    const handleQuestionChange = (index, field, value) => {
        const newQuestions = [...questions];
        newQuestions[index][field] = value;
        setQuestions(newQuestions);
    };

    const handleOptionChange = (qIndex, oIndex, value) => {
        const newQuestions = [...questions];
        newQuestions[qIndex].options[oIndex] = value;
        setQuestions(newQuestions);
    };

    const addQuestion = () => {
        setQuestions([
            ...questions,
            {
                question: '',
                options: ['', '', '', ''],
                correctAnswer: 0,
                points: 1
            }
        ]);
    };

    const removeQuestion = (index) => {
        const newQuestions = questions.filter((_, i) => i !== index);
        setQuestions(newQuestions);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        const quizData = {
            courseId, // Used for creation
            title,
            description,
            passingScore,
            questions
        };

        try {
            if (isEditing) {
                await api.put(`/quizzes/${quizId}`, quizData);
                toast.success('Quiz updated successfully');
            } else {
                await api.post('/quizzes', quizData);
                toast.success('Quiz created successfully');
            }
            navigate(`/instructor/course/${courseId}`);
        } catch (error) {
            console.error('Save quiz error:', error);
            toast.error(error.response?.data?.message || 'Failed to save quiz');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center">Loading quiz editor...</div>;

    return (
        <div className="container-custom py-8">
            <button
                onClick={() => navigate(`/instructor/course/${courseId}`)}
                className="flex items-center text-gray-600 mb-6 hover:text-primary"
            >
                <FaArrowLeft className="mr-2" /> Back to Course
            </button>

            <h1 className="text-3xl font-bold mb-8">{isEditing ? 'Edit Quiz' : 'Create New Quiz'}</h1>

            <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Info */}
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                    <h2 className="text-xl font-bold mb-4 text-gray-800">Basic Details</h2>
                    <div className="grid grid-cols-1 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Quiz Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="input w-full"
                                required
                                placeholder="e.g., Final Exam"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="input w-full h-24"
                                placeholder="Brief description of the quiz..."
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Passing Score (%)</label>
                            <input
                                type="number"
                                value={passingScore}
                                onChange={(e) => setPassingScore(e.target.value)}
                                className="input w-32"
                                min="0"
                                max="100"
                            />
                        </div>
                    </div>
                </div>

                {/* Questions */}
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-800">Questions ({questions.length})</h2>
                        <button
                            type="button"
                            onClick={addQuestion}
                            className="btn btn-outline flex items-center"
                        >
                            <FaPlus className="mr-2" /> Add Question
                        </button>
                    </div>

                    {questions.map((q, qIndex) => (
                        <div key={qIndex} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 relative group">
                            <button
                                type="button"
                                onClick={() => removeQuestion(qIndex)}
                                className="absolute top-4 right-4 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Remove Question"
                            >
                                <FaTrash />
                            </button>

                            <div className="mb-4 pr-8">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Question {qIndex + 1}
                                </label>
                                <input
                                    type="text"
                                    value={q.question}
                                    onChange={(e) => handleQuestionChange(qIndex, 'question', e.target.value)}
                                    className="input w-full"
                                    required
                                    placeholder="Enter question text..."
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {q.options.map((opt, oIndex) => (
                                    <div key={oIndex} className="flex items-center">
                                        <div
                                            className={`
                                                w-6 h-6 rounded-full border-2 mr-3 flex items-center justify-center cursor-pointer transition-colors
                                                ${q.correctAnswer === oIndex ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-green-300'}
                                            `}
                                            onClick={() => handleQuestionChange(qIndex, 'correctAnswer', oIndex)}
                                            title="Mark as correct answer"
                                        >
                                            {q.correctAnswer === oIndex && <div className="w-3 h-3 bg-green-500 rounded-full" />}
                                        </div>
                                        <input
                                            type="text"
                                            value={opt}
                                            onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                                            className="input w-full text-sm"
                                            required
                                            placeholder={`Option ${oIndex + 1}`}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn btn-primary flex items-center px-8"
                    >
                        {saving ? 'Saving...' : <><FaSave className="mr-2" /> Save Quiz</>}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default QuizEditor;
