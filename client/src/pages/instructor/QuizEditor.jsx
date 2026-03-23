import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FaPlus, FaTrash, FaCheckCircle, FaSave, FaArrowLeft, FaBolt, FaSync } from 'react-icons/fa';

const QuizEditor = () => {
    const { courseId, quizId } = useParams();
    const navigate = useNavigate();
    const isEditing = !!quizId;

    const [loading, setLoading] = useState(isEditing);
    const [saving, setSaving] = useState(false);
    const [generating, setGenerating] = useState(false);

    // AI topic input
    const [aiTopic, setAiTopic] = useState('');
    const [aiCount, setAiCount] = useState(5);

    // Quiz State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [passingScore, setPassingScore] = useState(70);
    const [questions, setQuestions] = useState([
        { question: '', options: ['', '', '', ''], correctAnswer: 0, points: 1 }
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
                        if (q.questions?.length > 0) setQuestions(q.questions);
                    }
                } catch {
                    toast.error('Failed to load quiz');
                } finally {
                    setLoading(false);
                }
            };
            fetchQuiz();
        }
    }, [quizId, isEditing]);

    // ── Handlers ────────────────────────────────────────────
    const handleQuestionChange = (index, field, value) => {
        setQuestions(prev => prev.map((q, i) => i === index ? { ...q, [field]: value } : q));
    };

    const handleOptionChange = (qIndex, oIndex, value) => {
        setQuestions(prev => prev.map((q, i) => {
            if (i !== qIndex) return q;
            const opts = [...q.options];
            opts[oIndex] = value;
            return { ...q, options: opts };
        }));
    };

    const addQuestion = () => {
        setQuestions(prev => [...prev, { question: '', options: ['', '', '', ''], correctAnswer: 0, points: 1 }]);
    };

    const removeQuestion = (index) => {
        setQuestions(prev => prev.filter((_, i) => i !== index));
    };

    // ── AI Generate ─────────────────────────────────────────
    const handleAIGenerate = async () => {
        if (!aiTopic.trim()) {
            toast.error('Please enter a topic for AI to generate questions about.');
            return;
        }
        setGenerating(true);
        try {
            const res = await api.post('/quizzes/generate-ai', {
                topic: aiTopic.trim(),
                count: Number(aiCount),
            });
            const generated = res.data?.data || [];
            if (!generated.length) {
                toast.error('AI returned no questions. Try a different topic.');
                return;
            }
            // Replace or append
            setQuestions(generated);
            toast.success(`✅ ${generated.length} questions generated! Review and edit before saving.`);
        } catch (err) {
            const msg =
                err.response?.status === 429
                    ? 'Rate limit reached — try again later.'
                    : err.response?.data?.message || 'Failed to generate questions.';
            toast.error(msg);
        } finally {
            setGenerating(false);
        }
    };

    // ── Submit ───────────────────────────────────────────────
    const handleSubmit = async (e) => {
        e.preventDefault();
        // Validate all questions are filled
        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            if (!q.question.trim()) { toast.error(`Question ${i + 1} is empty`); return; }
            if (q.options.some(o => !o.trim())) { toast.error(`Question ${i + 1} has empty options`); return; }
        }
        setSaving(true);
        try {
            if (isEditing) {
                await api.put(`/quizzes/${quizId}`, { courseId, title, description, passingScore, questions });
                toast.success('Quiz updated successfully');
            } else {
                await api.post('/quizzes', { courseId, title, description, passingScore, questions });
                toast.success('Quiz created successfully');
            }
            navigate(`/instructor/course/${courseId}`);
        } catch (error) {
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

            {/* ── AI GENERATOR PANEL ────────────────────────── */}
            <div className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-6 mb-8 text-white shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                    <FaBolt size={20} className="text-yellow-300" />
                    <div>
                        <h2 className="font-bold text-lg leading-tight">AI Question Generator</h2>
                        <p className="text-violet-200 text-xs mt-0.5">Describe the topic and AI will generate all questions and options automatically</p>
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        value={aiTopic}
                        onChange={(e) => setAiTopic(e.target.value)}
                        placeholder="e.g. Python loops and functions, React hooks, World War II causes..."
                        className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-white placeholder-violet-300 text-sm focus:outline-none focus:ring-2 focus:ring-white/40"
                        onKeyDown={(e) => e.key === 'Enter' && handleAIGenerate()}
                    />
                    <select
                        value={aiCount}
                        onChange={(e) => setAiCount(e.target.value)}
                        className="bg-white/10 border border-white/20 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
                    >
                        {[3, 5, 7, 10].map(n => (
                            <option key={n} value={n} className="text-gray-800">{n} questions</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={handleAIGenerate}
                        disabled={generating}
                        className="flex items-center justify-center gap-2 px-6 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold rounded-xl text-sm disabled:opacity-60 transition whitespace-nowrap"
                    >
                        {generating
                            ? <><FaSync size={13} className="animate-spin" /> Generating…</>
                            : <><FaBolt size={13} /> Generate</>}
                    </button>
                </div>
                {generating && (
                    <p className="text-violet-200 text-xs mt-3 animate-pulse">
                        AI is writing {aiCount} questions… this usually takes 5–15 seconds
                    </p>
                )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Info */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h2 className="text-xl font-bold mb-4 text-gray-800">Basic Details</h2>
                    <div className="grid grid-cols-1 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Quiz Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="input w-full"
                                required
                                placeholder="e.g., Chapter 1 Quiz"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="input w-full h-20 resize-none"
                                placeholder="Brief description of the quiz..."
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Passing Score (%)</label>
                            <input
                                type="number"
                                value={passingScore}
                                onChange={(e) => setPassingScore(e.target.value)}
                                className="input w-28"
                                min="0"
                                max="100"
                            />
                        </div>
                    </div>
                </div>

                {/* Questions */}
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-800">
                            Questions ({questions.length})
                        </h2>
                        <button
                            type="button"
                            onClick={addQuestion}
                            className="btn btn-outline flex items-center gap-2"
                        >
                            <FaPlus size={12} /> Add Question
                        </button>
                    </div>

                    {questions.map((q, qIndex) => (
                        <div key={qIndex} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 relative group">
                            {/* Question number badge */}
                            <div className="flex justify-between items-start mb-4">
                                <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full">
                                    Q{qIndex + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => removeQuestion(qIndex)}
                                    className="text-gray-300 hover:text-red-500 transition-colors"
                                    title="Remove Question"
                                >
                                    <FaTrash size={14} />
                                </button>
                            </div>

                            {/* Question text */}
                            <div className="mb-5">
                                <input
                                    type="text"
                                    value={q.question}
                                    onChange={(e) => handleQuestionChange(qIndex, 'question', e.target.value)}
                                    className="input w-full font-medium"
                                    required
                                    placeholder="Enter question text..."
                                />
                            </div>

                            {/* Options */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {q.options.map((opt, oIndex) => (
                                    <div
                                        key={oIndex}
                                        className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${
                                            q.correctAnswer === oIndex
                                                ? 'border-green-400 bg-green-50'
                                                : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        {/* Correct answer selector */}
                                        <div
                                            className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                                                q.correctAnswer === oIndex
                                                    ? 'border-green-500 bg-green-500'
                                                    : 'border-gray-300 hover:border-green-400'
                                            }`}
                                            onClick={() => handleQuestionChange(qIndex, 'correctAnswer', oIndex)}
                                            title="Mark as correct answer"
                                        >
                                            {q.correctAnswer === oIndex && (
                                                <FaCheckCircle size={12} className="text-white" />
                                            )}
                                        </div>
                                        <input
                                            type="text"
                                            value={opt}
                                            onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                                            className="flex-1 bg-transparent text-sm outline-none"
                                            required
                                            placeholder={`Option ${oIndex + 1}`}
                                        />
                                        {q.correctAnswer === oIndex && (
                                            <span className="text-xs text-green-600 font-semibold whitespace-nowrap">Correct</span>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Explanation (shown if AI generated it) */}
                            {q.explanation && (
                                <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg px-4 py-2 text-xs text-blue-700">
                                    <span className="font-semibold">💡 Explanation:</span> {q.explanation}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn btn-primary flex items-center gap-2 px-8"
                    >
                        {saving ? 'Saving...' : <><FaSave size={14} /> Save Quiz</>}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default QuizEditor;
