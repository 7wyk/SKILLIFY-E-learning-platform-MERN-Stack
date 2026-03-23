import { useState, useRef, useEffect } from 'react';
import api from '../../services/api';
import { FaRobot, FaPaperPlane, FaTimes, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import toast from 'react-hot-toast';

/**
 * LessonAssistant — AI-powered Q&A panel for students
 * Props:
 *   lessonId (string, required) — MongoDB ID of the current lesson
 */
const LessonAssistant = ({ lessonId }) => {
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [history, setHistory] = useState([]);
    const answerRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    useEffect(() => {
        if (answer && answerRef.current) {
            answerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }, [answer]);

    const handleAsk = async () => {
        const trimmed = question.trim();
        if (!trimmed) {
            toast.error('Please enter a question first');
            return;
        }
        if (trimmed.length > 500) {
            toast.error('Question is too long (max 500 characters)');
            return;
        }

        setLoading(true);
        setError('');
        setAnswer('');

        try {
            const res = await api.post('/ai-assistant/ask', {
                lessonId,
                question: trimmed,
            });

            const aiAnswer = res.data?.data?.answer || 'No answer received.';
            setAnswer(aiAnswer);
            setHistory((prev) => [{ question: trimmed, answer: aiAnswer }, ...prev].slice(0, 5));
            setQuestion('');
        } catch (err) {
            const msg =
                err.response?.status === 429
                    ? 'Rate limit reached — you can ask up to 10 questions per hour.'
                    : err.response?.status === 403
                    ? 'You must be enrolled in this course to use the AI assistant.'
                    : err.response?.data?.message || 'Failed to get an answer. Please try again.';
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleAsk();
        }
    };

    const clearAnswer = () => {
        setAnswer('');
        setError('');
        setQuestion('');
    };

    return (
        <div className="mt-6 rounded-2xl border border-indigo-100 shadow-sm overflow-hidden bg-white">
            {/* Header toggle */}
            <button
                onClick={() => setIsOpen((prev) => !prev)}
                className="w-full flex items-center justify-between px-5 py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 transition-all"
            >
                <div className="flex items-center gap-3">
                    <FaRobot size={20} />
                    <span className="font-semibold text-base">AI Lesson Assistant</span>
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">Powered by DeepSeek</span>
                </div>
                {isOpen ? <FaChevronUp size={14} /> : <FaChevronDown size={14} />}
            </button>

            {isOpen && (
                <div className="p-5">
                    {/* Question input */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                            <textarea
                                ref={inputRef}
                                value={question}
                                onChange={(e) => setQuestion(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Ask anything about this lesson… (Enter to send)"
                                rows={2}
                                maxLength={500}
                                disabled={loading}
                                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent placeholder-gray-400 disabled:bg-gray-50 transition"
                            />
                            <span className="absolute bottom-2 right-3 text-xs text-gray-400">
                                {question.length}/500
                            </span>
                        </div>

                        <button
                            onClick={handleAsk}
                            disabled={loading || !question.trim()}
                            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all self-start sm:self-end"
                        >
                            {loading ? (
                                <>
                                    <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                                    <span>Thinking…</span>
                                </>
                            ) : (
                                <>
                                    <FaPaperPlane size={13} />
                                    <span>Ask AI</span>
                                </>
                            )}
                        </button>
                    </div>

                    {/* Loading state */}
                    {loading && (
                        <div className="mt-4 flex items-center gap-3 bg-indigo-50 rounded-xl px-4 py-3">
                            <span className="animate-spin w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full" />
                            <span className="text-sm text-indigo-700">AI is generating your answer…</span>
                        </div>
                    )}

                    {/* Error display */}
                    {error && !loading && (
                        <div className="mt-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex justify-between items-start">
                            <p className="text-sm text-red-700">{error}</p>
                            <button onClick={clearAnswer} className="ml-3 text-red-400 hover:text-red-600">
                                <FaTimes size={12} />
                            </button>
                        </div>
                    )}

                    {/* Answer display */}
                    {answer && !loading && (
                        <div ref={answerRef} className="mt-4 bg-gradient-to-br from-indigo-50 to-violet-50 rounded-xl border border-indigo-100 p-4">
                            <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center gap-2">
                                    <FaRobot size={14} className="text-indigo-600" />
                                    <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">
                                        AI Answer
                                    </span>
                                </div>
                                <button onClick={clearAnswer} className="text-gray-400 hover:text-gray-600">
                                    <FaTimes size={12} />
                                </button>
                            </div>
                            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{answer}</p>
                        </div>
                    )}

                    {/* Conversation history */}
                    {history.length > 1 && (
                        <div className="mt-4">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                                Previous Questions
                            </p>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {history.slice(1).map((item, i) => (
                                    <div
                                        key={i}
                                        className="border border-gray-100 rounded-xl p-3 bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
                                        onClick={() => {
                                            setAnswer(item.answer);
                                            setQuestion(item.question);
                                        }}
                                    >
                                        <p className="text-xs font-medium text-gray-700 truncate">Q: {item.question}</p>
                                        <p className="text-xs text-gray-500 truncate mt-0.5">A: {item.answer}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <p className="mt-3 text-xs text-gray-400">
                        💡 Ask questions about this lesson&apos;s content. Limit: 10 questions/hour.
                    </p>
                </div>
            )}
        </div>
    );
};

export default LessonAssistant;
