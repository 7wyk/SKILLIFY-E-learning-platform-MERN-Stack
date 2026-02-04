import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FaCheckCircle, FaTimesCircle, FaClock, FaArrowRight, FaArrowLeft } from 'react-icons/fa';

const QuizPlayer = () => {
    const { courseId, quizId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [quiz, setQuiz] = useState(null);
    const [answers, setAnswers] = useState({}); // { [questionIndex]: selectedOptionIndex }
    const [result, setResult] = useState(null); // Result from backend after submission

    useEffect(() => {
        const fetchQuiz = async () => {
            try {
                const res = await api.get(`/quizzes/${quizId}`);
                if (res.data.success) {
                    setQuiz(res.data.data);
                }
            } catch (error) {
                console.error('Error fetching quiz:', error);
                toast.error('Failed to load quiz');
            } finally {
                setLoading(false);
            }
        };

        fetchQuiz();
    }, [quizId]);

    const handleOptionSelect = (qIndex, oIndex) => {
        if (result) return; // Disable changing if result exists
        setAnswers(prev => ({
            ...prev,
            [qIndex]: oIndex
        }));
    };

    const handleSubmit = async () => {
        if (Object.keys(answers).length < quiz.questions.length) {
            if (!window.confirm("You haven't answered all questions. Submit anyway?")) return;
        }

        setSubmitting(true);

        // Transform answers to array matching question indices
        const answersArray = quiz.questions.map((_, index) => answers[index] ?? null);

        try {
            const res = await api.post(`/quizzes/${quizId}/submit`, { answers: answersArray });
            if (res.data.success) {
                setResult(res.data.data);
                toast.success(res.data.data.passed ? 'Quiz Passed!' : 'Quiz Submitted');
                // Scroll to top to see score
                window.scrollTo(0, 0);
            }
        } catch (error) {
            console.error('Submit quiz error:', error);
            toast.error('Failed to submit quiz');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center">Loading quiz...</div>;

    if (!quiz) return <div className="container-custom py-12">Quiz not found</div>;

    return (
        <div className="container-custom py-12 min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 mb-8">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800 mb-2">{quiz.title}</h1>
                        <p className="text-gray-600 mb-4">{quiz.description}</p>
                        <div className="flex items-center text-sm text-gray-500 space-x-6">
                            <span>{quiz.questions.length} Questions</span>
                            <span>Pass Mark: {quiz.passingScore}%</span>
                            {/* <span><FaClock className="inline mr-1" /> No Timer</span> */}
                        </div>
                    </div>
                    {/* Score Card (Visible after result) */}
                    {result && (
                        <div className={`text-center p-4 rounded-lg border ${result.passed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                            <div className={`text-3xl font-bold ${result.passed ? 'text-green-600' : 'text-red-600'}`}>
                                {Math.round(result.percentage)}%
                            </div>
                            <div className={`font-semibold ${result.passed ? 'text-green-700' : 'text-red-700'}`}>
                                {result.passed ? 'PASSED' : 'FAILED'}
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                                Score: {result.score} / {result.totalPoints}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Questions List */}
            <div className="space-y-6">
                {quiz.questions.map((q, qIndex) => {
                    const selected = answers[qIndex];
                    const isCorrect = result?.results?.[qIndex]?.isCorrect;
                    const correctAnswer = result?.results?.[qIndex]?.correctAnswer;

                    return (
                        <div key={qIndex} className={`bg-white p-8 rounded-lg shadow-sm border ${result
                                ? (isCorrect ? 'border-green-200 ring-1 ring-green-100' : 'border-red-200 ring-1 ring-red-100')
                                : 'border-gray-100'
                            }`}>
                            <h3 className="text-lg font-semibold text-gray-800 mb-6">
                                <span className="text-primary mr-2">{qIndex + 1}.</span> {q.question}
                            </h3>

                            <div className="space-y-3">
                                {q.options.map((opt, oIndex) => {
                                    /* Styling logic for result state */
                                    let optionClass = "border-gray-200 hover:bg-gray-50 hover:border-gray-300";
                                    let icon = null;

                                    if (result) {
                                        if (oIndex === correctAnswer) {
                                            optionClass = "bg-green-100 border-green-300 text-green-800";
                                            icon = <FaCheckCircle className="text-green-600 ml-auto" />;
                                        } else if (selected === oIndex && oIndex !== correctAnswer) {
                                            optionClass = "bg-red-100 border-red-300 text-red-800";
                                            icon = <FaTimesCircle className="text-red-600 ml-auto" />;
                                        } else {
                                            optionClass = "border-gray-100 opacity-50";
                                        }
                                    } else if (selected === oIndex) {
                                        optionClass = "bg-primary/10 border-primary text-primary font-medium";
                                    }

                                    return (
                                        <div
                                            key={oIndex}
                                            onClick={() => handleOptionSelect(qIndex, oIndex)}
                                            className={`
                                                flex items-center p-4 rounded-lg border cursor-pointer transition-all
                                                ${optionClass}
                                            `}
                                        >
                                            <div className={`w-5 h-5 rounded-full border mr-3 flex items-center justify-center ${selected === oIndex || (result && oIndex === correctAnswer) ? 'border-current' : 'border-gray-300'
                                                }`}>
                                                {(selected === oIndex || (result && oIndex === correctAnswer)) && (
                                                    <div className="w-2.5 h-2.5 rounded-full bg-current" />
                                                )}
                                            </div>
                                            <span>{opt}</span>
                                            {icon}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Explanation (if available and result shown) */}
                            {result && !isCorrect && result.results[qIndex].explanation && (
                                <div className="mt-4 p-4 bg-yellow-50 text-yellow-800 rounded text-sm">
                                    <strong>Explanation:</strong> {result.results[qIndex].explanation}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Footer Actions */}
            <div className="mt-8 flex justify-between">
                <button
                    onClick={() => navigate(result ? `/student/my-courses` : `/course/${courseId}`)}
                    className="btn btn-outline"
                >
                    {result ? 'Back to Dashboard' : 'Cancel'}
                </button>

                {!result && (
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="btn btn-primary px-8 py-3 text-lg"
                    >
                        {submitting ? 'Submitting...' : 'Submit Quiz'}
                    </button>
                )}
            </div>
        </div>
    );
};

export default QuizPlayer;
