import { useState, useEffect } from 'react';
import api from '../../services/api';
import { FaBolt, FaSave, FaSync, FaLightbulb } from 'react-icons/fa';
import toast from 'react-hot-toast';

/**
 * FlashcardGenerator — AI flashcard creation tool for instructors
 * Props:
 *   lessonId (string, required) — MongoDB ID of the lesson
 *   lessonTitle (string, optional) — display name for the lesson
 */
const FlashcardGenerator = ({ lessonId, lessonTitle }) => {
    const [flashcards, setFlashcards] = useState([]);
    const [flipped, setFlipped] = useState({});
    const [generating, setGenerating] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [loadingExisting, setLoadingExisting] = useState(false);

    // Load existing saved flashcards on mount
    useEffect(() => {
        if (!lessonId) return;
        const fetchSaved = async () => {
            setLoadingExisting(true);
            try {
                const res = await api.get(`/ai/flashcards/lesson/${lessonId}`);
                if (res.data?.data?.length) {
                    setFlashcards(res.data.data);
                    setSaved(true);
                }
            } catch {
                // No saved flashcards, that's fine
            } finally {
                setLoadingExisting(false);
            }
        };
        fetchSaved();
    }, [lessonId]);

    const handleGenerate = async () => {
        setGenerating(true);
        setSaved(false);
        setFlipped({});
        try {
            const res = await api.post('/ai/flashcards/generate', { lessonId });
            const cards = res.data?.data?.flashcards || [];
            if (!cards.length) {
                toast.error('No flashcards were generated. Please ensure the lesson has content.');
                return;
            }
            setFlashcards(cards);
            toast.success(`${cards.length} flashcards generated! Review and save them.`);
        } catch (err) {
            const msg =
                err.response?.status === 429
                    ? 'Rate limit reached — try again in an hour.'
                    : err.response?.data?.message || 'Failed to generate flashcards.';
            toast.error(msg);
        } finally {
            setGenerating(false);
        }
    };

    const handleSave = async () => {
        if (!flashcards.length) return;
        setSaving(true);
        try {
            await api.post('/ai/flashcards/save', { lessonId, flashcards });
            setSaved(true);
            toast.success('Flashcards saved to database successfully!');
        } catch (err) {
            const msg = err.response?.data?.message || 'Failed to save flashcards.';
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const toggleFlip = (index) => {
        setFlipped((prev) => ({ ...prev, [index]: !prev[index] }));
    };

    const handleEditQuestion = (index, value) => {
        setFlashcards((prev) =>
            prev.map((card, i) => (i === index ? { ...card, question: value } : card))
        );
        setSaved(false);
    };

    const handleEditAnswer = (index, value) => {
        setFlashcards((prev) =>
            prev.map((card, i) => (i === index ? { ...card, answer: value } : card))
        );
        setSaved(false);
    };

    const handleDelete = (index) => {
        setFlashcards((prev) => prev.filter((_, i) => i !== index));
        setSaved(false);
    };

    return (
        <div className="bg-white rounded-2xl border border-amber-100 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <FaLightbulb size={20} />
                        <div>
                            <h3 className="font-bold text-lg">AI Flashcard Generator</h3>
                            {lessonTitle && (
                                <p className="text-amber-100 text-xs mt-0.5">
                                    Lesson: {lessonTitle}
                                </p>
                            )}
                        </div>
                    </div>
                    {saved && (
                        <span className="text-xs bg-white/20 px-3 py-1 rounded-full">
                            ✓ Saved
                        </span>
                    )}
                </div>
            </div>

            <div className="p-6">
                {/* Action buttons */}
                <div className="flex flex-wrap gap-3 mb-6">
                    <button
                        onClick={handleGenerate}
                        disabled={generating || saving}
                        className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        {generating ? (
                            <>
                                <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                                <span>Generating…</span>
                            </>
                        ) : (
                            <>
                                <FaBolt size={14} />
                                <span>{flashcards.length ? 'Regenerate' : 'Generate Flashcards'}</span>
                            </>
                        )}
                    </button>

                    {flashcards.length > 0 && (
                        <button
                            onClick={handleSave}
                            disabled={saving || generating || saved}
                            className="flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {saving ? (
                                <>
                                    <FaSync size={13} className="animate-spin" />
                                    <span>Saving…</span>
                                </>
                            ) : (
                                <>
                                    <FaSave size={13} />
                                    <span>{saved ? 'Saved ✓' : 'Save to Database'}</span>
                                </>
                            )}
                        </button>
                    )}
                </div>

                {/* Loading existing */}
                {loadingExisting && (
                    <div className="flex items-center gap-3 bg-amber-50 rounded-xl px-4 py-3 mb-4">
                        <span className="animate-spin w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full" />
                        <span className="text-sm text-amber-700">Loading saved flashcards…</span>
                    </div>
                )}

                {/* Generating state */}
                {generating && (
                    <div className="flex items-center gap-3 bg-amber-50 rounded-xl px-4 py-4 mb-4">
                        <span className="animate-spin w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full" />
                        <div>
                            <p className="text-sm font-medium text-amber-800">AI is creating flashcards…</p>
                            <p className="text-xs text-amber-600">This may take a few seconds</p>
                        </div>
                    </div>
                )}

                {/* Empty state */}
                {!generating && !loadingExisting && flashcards.length === 0 && (
                    <div className="text-center py-10 text-gray-400">
                        <FaLightbulb size={36} className="mx-auto mb-3 opacity-30" />
                        <p className="text-sm">
                            Click <strong>Generate Flashcards</strong> to create revision cards from this lesson.
                        </p>
                        <p className="text-xs mt-1">Limit: 10 generations per hour</p>
                    </div>
                )}

                {/* Flashcard grid */}
                {flashcards.length > 0 && !generating && (
                    <>
                        <p className="text-xs text-gray-500 mb-4">
                            {flashcards.length} flashcard{flashcards.length !== 1 ? 's' : ''} — Click a card to reveal the answer. You can edit before saving.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {flashcards.map((card, index) => (
                                <div key={index} className="group relative">
                                    {/* Card */}
                                    <div
                                        className="relative cursor-pointer rounded-2xl border border-gray-200 overflow-hidden transition-all hover:shadow-md"
                                        style={{ minHeight: '160px' }}
                                        onClick={() => toggleFlip(index)}
                                    >
                                        {/* Question side */}
                                        <div
                                            className={`absolute inset-0 p-4 bg-white flex flex-col justify-between transition-opacity duration-300 ${
                                                flipped[index] ? 'opacity-0 pointer-events-none' : 'opacity-100'
                                            }`}
                                        >
                                            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">
                                                Question
                                            </span>
                                            <p className="text-sm font-medium text-gray-800 flex-1">
                                                {card.question}
                                            </p>
                                            <span className="text-xs text-gray-400 mt-2">Click to reveal answer →</span>
                                        </div>

                                        {/* Answer side */}
                                        <div
                                            className={`absolute inset-0 p-4 bg-gradient-to-br from-amber-50 to-orange-50 flex flex-col justify-between transition-opacity duration-300 ${
                                                flipped[index] ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                            }`}
                                        >
                                            <span className="text-[10px] font-bold text-orange-500 uppercase tracking-widest mb-1">
                                                Answer
                                            </span>
                                            <p className="text-sm text-gray-800 flex-1">{card.answer}</p>
                                            <span className="text-xs text-gray-400 mt-2">← Click to flip back</span>
                                        </div>
                                    </div>

                                    {/* Edit overlay (shows on hover) */}
                                    <div className="absolute top-2 right-2 hidden group-hover:flex gap-1 z-10">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const newQ = prompt('Edit question:', card.question);
                                                if (newQ !== null) handleEditQuestion(index, newQ);
                                            }}
                                            className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 shadow-sm"
                                            title="Edit question"
                                        >
                                            Edit Q
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const newA = prompt('Edit answer:', card.answer);
                                                if (newA !== null) handleEditAnswer(index, newA);
                                            }}
                                            className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-600 hover:bg-gray-50 shadow-sm"
                                            title="Edit answer"
                                        >
                                            Edit A
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDelete(index);
                                            }}
                                            className="bg-white border border-red-200 rounded-lg px-2 py-1 text-xs text-red-500 hover:bg-red-50 shadow-sm"
                                            title="Delete card"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default FlashcardGenerator;
