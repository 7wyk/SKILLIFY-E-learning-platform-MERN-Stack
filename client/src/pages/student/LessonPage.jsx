import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
    FaPlay, FaArrowLeft, FaBookOpen, FaComments,
    FaHeart, FaRegHeart, FaSpinner, FaPaperPlane, FaChevronDown,
    FaChevronUp, FaCheckCircle, FaLock
} from 'react-icons/fa';
import toast from 'react-hot-toast';
import LessonAssistant from '../../components/student/LessonAssistant';

const LessonPage = () => {
    const { courseId, lessonId } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const videoRef = useRef(null);

    // Lesson & video
    const [lesson, setLesson] = useState(null);
    const [videoUrl, setVideoUrl] = useState(null);
    const [course, setCourse] = useState(null);
    const [allLessons, setAllLessons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [videoLoading, setVideoLoading] = useState(true);
    const [videoError, setVideoError] = useState('');
    const [, setIsPlaying] = useState(false);
    const [showPlayOverlay, setShowPlayOverlay] = useState(true);
    const [completed, setCompleted] = useState(false);

    // Tabs
    const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'comments' | 'ai'

    // Comments/Discussion
    const [comments, setComments] = useState([]);
    const [commentText, setCommentText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [commentsLoading, setCommentsLoading] = useState(false);
    const [expandedReplies, setExpandedReplies] = useState({});
    const [replyText, setReplyText] = useState({});
    const [replyingTo, setReplyingTo] = useState(null);

    // ─── Fetch lesson meta + course + video url ───────────────────────────────
    useEffect(() => {
        window.scrollTo(0, 0);
        const init = async () => {
            setLoading(true);
            setVideoLoading(true);
            setVideoError('');
            setVideoUrl(null);
            setShowPlayOverlay(true);
            setIsPlaying(false);
            setCompleted(false);

            try {
                // 1. Fetch lesson metadata
                const lessonRes = await api.get(`/lessons/${lessonId}`);
                const lessonData = lessonRes.data.data;
                setLesson(lessonData);

                // 2. Fetch course (for sidebar lessons list)
                const courseRes = await api.get(`/courses/${courseId}`);
                const courseData = courseRes.data.data;
                setCourse(courseData);
                setAllLessons(courseData.lessons || []);

                // 3. Fetch secure video URL
                try {
                    const videoRes = await api.get(`/lessons/${lessonId}/access`);
                    if (videoRes.data.success) {
                        setVideoUrl(videoRes.data.data.videoUrl);
                    }
                } catch (videoErr) {
                    const msg = videoErr.response?.data?.message || 'Video unavailable';
                    setVideoError(msg);
                    if (msg.includes('enrolled')) {
                        toast.error('You must be enrolled to watch this lesson.');
                    }
                }
            } catch (err) {
                toast.error('Failed to load lesson');
                console.error(err);
            } finally {
                setLoading(false);
                setVideoLoading(false);
            }
        };
        init();
    }, [lessonId, courseId]);

    // ─── Comments ────────────────────────────────────────────────────────────
    useEffect(() => {
        if (activeTab === 'comments' && courseId) {
            fetchComments();
        }
    }, [activeTab, courseId]);

    const fetchComments = async () => {
        setCommentsLoading(true);
        try {
            const res = await api.get(`/discussions/course/${courseId}`);
            setComments(res.data.data || []);
        } catch (err) {
            console.error('Failed to fetch comments:', err);
        } finally {
            setCommentsLoading(false);
        }
    };

    const handleCommentSubmit = async (e) => {
        e.preventDefault();
        const text = commentText.trim();
        if (!text) return;
        setSubmitting(true);
        try {
            await api.post('/discussions', { courseId, content: text });
            setCommentText('');
            toast.success('Comment posted!');
            fetchComments();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to post comment');
        } finally {
            setSubmitting(false);
        }
    };

    const handleReplySubmit = async (parentId) => {
        const text = (replyText[parentId] || '').trim();
        if (!text) return;
        setSubmitting(true);
        try {
            await api.post('/discussions', { courseId, content: text, parentMessage: parentId });
            setReplyText((prev) => ({ ...prev, [parentId]: '' }));
            setReplyingTo(null);
            toast.success('Reply posted!');
            fetchComments();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to post reply');
        } finally {
            setSubmitting(false);
        }
    };

    const handleLike = async (messageId) => {
        try {
            await api.post(`/discussions/${messageId}/like`);
            fetchComments();
        } catch (err) {
            toast.error('Failed to like');
        }
    };

    // ─── Video controls ───────────────────────────────────────────────────────
    const handlePlayClick = () => {
        if (!videoUrl) return;
        setShowPlayOverlay(false);
        setIsPlaying(true);
        videoRef.current?.play();
    };

    const handleVideoPlay = () => setIsPlaying(true);
    const handleVideoPause = () => setIsPlaying(false);

    const handleVideoEnded = async () => {
        setIsPlaying(false);
        setCompleted(true);
        try {
            await api.post(`/progress/${courseId}/lessons/${lessonId}/complete`);
            toast.success('🎉 Lesson completed!');
        } catch (err) {
            console.error('Failed to mark complete:', err);
        }
    };

    // ─── Sidebar lesson navigation ────────────────────────────────────────────
    const currentIndex = allLessons.findIndex((l) => l._id === lessonId);
    const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
    const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

    const formatDuration = (secs) => {
        if (!secs) return '0:00';
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const timeAgo = (date) => {
        const diff = Date.now() - new Date(date).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'just now';
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    };

    // ─── Loading state ────────────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <FaSpinner className="animate-spin text-indigo-400 text-4xl" />
            </div>
        );
    }

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-gray-950 text-white">
            {/* ── Top Bar ─────────────────────────────────────────────────── */}
            <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 flex items-center gap-4">
                <button
                    onClick={() => navigate(`/course/${courseId}`)}
                    className="flex items-center gap-2 text-gray-400 hover:text-white transition text-sm"
                >
                    <FaArrowLeft size={13} />
                    Back to Course
                </button>
                <div className="h-4 w-px bg-gray-700" />
                <span className="text-sm text-gray-300 truncate font-medium">
                    {course?.title}
                </span>
                {lesson && (
                    <>
                        <span className="text-gray-600 text-sm">›</span>
                        <span className="text-sm text-white font-semibold truncate">
                            {lesson.title}
                        </span>
                    </>
                )}
            </div>

            <div className="flex h-[calc(100vh-52px)]">
                {/* ── Sidebar: Lesson List ─────────────────────────────────── */}
                <aside className="hidden lg:flex flex-col w-72 bg-gray-900 border-r border-gray-800 overflow-y-auto">
                    <div className="p-4 border-b border-gray-800">
                        <h2 className="text-sm font-bold text-gray-300 uppercase tracking-widest">
                            Course Content
                        </h2>
                        <p className="text-xs text-gray-500 mt-1">
                            {allLessons.length} lesson{allLessons.length !== 1 ? 's' : ''}
                        </p>
                    </div>
                    <div className="flex-1">
                        {allLessons.map((l, idx) => (
                            <Link
                                key={l._id}
                                to={`/course/${courseId}/lesson/${l._id}`}
                                className={`flex items-start gap-3 px-4 py-3.5 border-b border-gray-800/50 hover:bg-gray-800/60 transition group ${
                                    l._id === lessonId ? 'bg-indigo-900/40 border-l-2 border-l-indigo-500' : ''
                                }`}
                            >
                                <div className={`mt-0.5 w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold
                                    ${l._id === lessonId ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-400 group-hover:bg-gray-600'}`}>
                                    {idx + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`text-sm font-medium truncate ${l._id === lessonId ? 'text-indigo-300' : 'text-gray-300'}`}>
                                        {l.title}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {formatDuration(l.duration)}
                                    </p>
                                </div>
                                {l._id === lessonId && (
                                    <FaPlay size={10} className="text-indigo-400 mt-1 flex-shrink-0" />
                                )}
                            </Link>
                        ))}
                    </div>
                </aside>

                {/* ── Main Area ────────────────────────────────────────────── */}
                <div className="flex-1 flex flex-col overflow-y-auto">
                    {/* Video Player */}
                    <div className="relative bg-black w-full" style={{ aspectRatio: '16/9', maxHeight: '60vh' }}>
                        {videoLoading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black">
                                <FaSpinner className="animate-spin text-indigo-400 text-3xl" />
                            </div>
                        )}

                        {videoError && !videoLoading && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-center px-6">
                                <FaLock size={36} className="text-gray-600 mb-3" />
                                <p className="text-gray-300 font-semibold text-lg">Video Unavailable</p>
                                <p className="text-gray-500 text-sm mt-1">{videoError}</p>
                                {videoError.includes('enrolled') && (
                                    <Link
                                        to={`/course/${courseId}`}
                                        className="mt-4 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-sm font-medium transition"
                                    >
                                        Go Enroll
                                    </Link>
                                )}
                            </div>
                        )}

                        {videoUrl && !videoError && (
                            <>
                                <video
                                    ref={videoRef}
                                    className="w-full h-full object-contain bg-black"
                                    controlsList="nodownload"
                                    onPlay={handleVideoPlay}
                                    onPause={handleVideoPause}
                                    onEnded={handleVideoEnded}
                                    controls={!showPlayOverlay}
                                    src={videoUrl}
                                />

                                {/* Custom play overlay */}
                                {showPlayOverlay && (
                                    <div
                                        className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 cursor-pointer group"
                                        onClick={handlePlayClick}
                                    >
                                        {lesson?.thumbnail && (
                                            <img
                                                src={lesson.thumbnail}
                                                alt=""
                                                className="absolute inset-0 w-full h-full object-cover opacity-20"
                                            />
                                        )}
                                        <div className="relative z-10 flex flex-col items-center gap-4">
                                            <div className="w-20 h-20 rounded-full bg-indigo-600/90 flex items-center justify-center shadow-2xl group-hover:bg-indigo-500 group-hover:scale-110 transition-all duration-200">
                                                <FaPlay size={28} className="text-white ml-1" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-white font-bold text-xl drop-shadow">{lesson?.title}</p>
                                                <p className="text-gray-300 text-sm mt-1">
                                                    {lesson?.duration ? formatDuration(lesson.duration) : 'Click to play'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Completed badge */}
                                {completed && (
                                    <div className="absolute top-3 right-3 flex items-center gap-2 bg-green-600/90 text-white px-3 py-1.5 rounded-full text-sm font-semibold backdrop-blur">
                                        <FaCheckCircle size={13} />
                                        Completed
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* ── Prev / Next navigation ──────────────────────────── */}
                    <div className="flex items-center justify-between px-4 py-3 bg-gray-900 border-b border-gray-800 text-sm">
                        {prevLesson ? (
                            <Link
                                to={`/course/${courseId}/lesson/${prevLesson._id}`}
                                className="flex items-center gap-2 text-gray-400 hover:text-indigo-400 transition"
                            >
                                <FaArrowLeft size={12} />
                                <span className="hidden sm:inline truncate max-w-[180px]">{prevLesson.title}</span>
                                <span className="sm:hidden">Prev</span>
                            </Link>
                        ) : <div />}

                        <span className="text-gray-600 text-xs">
                            {currentIndex + 1} / {allLessons.length}
                        </span>

                        {nextLesson ? (
                            <Link
                                to={`/course/${courseId}/lesson/${nextLesson._id}`}
                                className="flex items-center gap-2 text-gray-400 hover:text-indigo-400 transition"
                            >
                                <span className="hidden sm:inline truncate max-w-[180px]">{nextLesson.title}</span>
                                <span className="sm:hidden">Next</span>
                                <FaArrowLeft size={12} className="rotate-180" />
                            </Link>
                        ) : <div />}
                    </div>

                    {/* ── Tabs ─────────────────────────────────────────────── */}
                    <div className="flex border-b border-gray-800 bg-gray-900 sticky top-0 z-10">
                        {[
                            { id: 'summary', label: 'Summary', icon: <FaBookOpen size={13} /> },
                            { id: 'comments', label: 'Discussion', icon: <FaComments size={13} /> },
                            { id: 'ai', label: 'AI Assistant', icon: <span className="text-xs">🤖</span> },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition ${
                                    activeTab === tab.id
                                        ? 'border-indigo-500 text-indigo-400'
                                        : 'border-transparent text-gray-500 hover:text-gray-300'
                                }`}
                            >
                                {tab.icon}
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* ── Tab Content ──────────────────────────────────────── */}
                    <div className="flex-1 p-5 md:p-8 max-w-4xl">

                        {/* SUMMARY TAB */}
                        {activeTab === 'summary' && lesson && (
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-white mb-4">
                                    {lesson.title}
                                </h1>
                                {lesson.description && (
                                    <div className="mb-6">
                                        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">
                                            About this lesson
                                        </h2>
                                        <p className="text-gray-300 leading-relaxed text-base whitespace-pre-line">
                                            {lesson.description}
                                        </p>
                                    </div>
                                )}
                                {lesson.content && (
                                    <div className="mb-6">
                                        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
                                            Lesson Notes
                                        </h2>
                                        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                                            <p className="text-gray-300 leading-relaxed text-sm whitespace-pre-line">
                                                {lesson.content}
                                            </p>
                                        </div>
                                    </div>
                                )}
                                {lesson.resources?.length > 0 && (
                                    <div>
                                        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
                                            Resources
                                        </h2>
                                        <div className="space-y-2">
                                            {lesson.resources.map((r, i) => (
                                                <a
                                                    key={i}
                                                    href={r.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center gap-3 px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg hover:border-indigo-500 transition text-sm text-indigo-400 hover:text-indigo-300"
                                                >
                                                    <FaBookOpen size={13} />
                                                    {r.title || r.url}
                                                    <span className="ml-auto text-xs text-gray-600 uppercase">
                                                        {r.type}
                                                    </span>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {!lesson.description && !lesson.content && (
                                    <p className="text-gray-600 italic mt-2">No summary available for this lesson.</p>
                                )}
                            </div>
                        )}

                        {/* COMMENTS / DISCUSSION TAB */}
                        {activeTab === 'comments' && (
                            <div>
                                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                    <FaComments className="text-indigo-400" />
                                    Course Discussion
                                </h2>

                                {/* Post comment */}
                                <form onSubmit={handleCommentSubmit} className="mb-8">
                                    <div className="flex gap-3">
                                        <div className="w-9 h-9 rounded-full bg-indigo-600 flex-shrink-0 flex items-center justify-center text-sm font-bold uppercase">
                                            {user?.name?.[0] || 'U'}
                                        </div>
                                        <div className="flex-1">
                                            <textarea
                                                value={commentText}
                                                onChange={(e) => setCommentText(e.target.value)}
                                                placeholder="Ask a question or share your thoughts…"
                                                rows={3}
                                                className="w-full bg-gray-900 border border-gray-700 text-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none placeholder-gray-500"
                                            />
                                            <div className="flex justify-end mt-2">
                                                <button
                                                    type="submit"
                                                    disabled={submitting || !commentText.trim()}
                                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg text-sm font-medium transition"
                                                >
                                                    {submitting ? <FaSpinner className="animate-spin" size={13} /> : <FaPaperPlane size={13} />}
                                                    Post
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </form>

                                {/* Comments list */}
                                {commentsLoading ? (
                                    <div className="flex justify-center py-10">
                                        <FaSpinner className="animate-spin text-indigo-400 text-2xl" />
                                    </div>
                                ) : comments.length === 0 ? (
                                    <div className="text-center py-12 text-gray-600">
                                        <FaComments size={36} className="mx-auto mb-3 opacity-30" />
                                        <p>No comments yet. Be the first to start the discussion!</p>
                                    </div>
                                ) : (
                                    <div className="space-y-5">
                                        {comments.map((comment) => {
                                            const liked = comment.likes?.includes(user?._id);
                                            const showReplies = expandedReplies[comment._id];
                                            return (
                                                <div key={comment._id} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                                                    {/* Comment header */}
                                                    <div className="flex items-center gap-3 mb-3">
                                                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 flex-shrink-0 flex items-center justify-center text-sm font-bold uppercase">
                                                            {comment.author?.name?.[0] || 'U'}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-semibold text-white">
                                                                {comment.author?.name || 'Student'}
                                                                {comment.author?.role === 'instructor' && (
                                                                    <span className="ml-2 text-xs bg-indigo-900 text-indigo-300 px-2 py-0.5 rounded-full">
                                                                        Instructor
                                                                    </span>
                                                                )}
                                                            </p>
                                                            <p className="text-xs text-gray-500">{timeAgo(comment.createdAt)}</p>
                                                        </div>
                                                        {comment.isPinned && (
                                                            <span className="ml-auto text-xs bg-amber-900/40 text-amber-400 px-2 py-0.5 rounded-full border border-amber-700/30">
                                                                📌 Pinned
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Content */}
                                                    <p className="text-gray-300 text-sm leading-relaxed mb-3 pl-12">
                                                        {comment.content}
                                                    </p>

                                                    {/* Actions */}
                                                    <div className="pl-12 flex items-center gap-4 text-xs text-gray-500">
                                                        <button
                                                            onClick={() => handleLike(comment._id)}
                                                            className="flex items-center gap-1.5 hover:text-rose-400 transition"
                                                        >
                                                            {liked ? <FaHeart className="text-rose-400" /> : <FaRegHeart />}
                                                            {comment.likes?.length || 0}
                                                        </button>
                                                        <button
                                                            onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                                                            className="hover:text-indigo-400 transition"
                                                        >
                                                            Reply
                                                        </button>
                                                        {comment.replies?.length > 0 && (
                                                            <button
                                                                onClick={() => setExpandedReplies(prev => ({ ...prev, [comment._id]: !prev[comment._id] }))}
                                                                className="flex items-center gap-1 hover:text-gray-300 transition"
                                                            >
                                                                {showReplies ? <FaChevronUp size={10} /> : <FaChevronDown size={10} />}
                                                                {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                                                            </button>
                                                        )}
                                                    </div>

                                                    {/* Reply input */}
                                                    {replyingTo === comment._id && (
                                                        <div className="mt-3 pl-12 flex gap-2">
                                                            <input
                                                                value={replyText[comment._id] || ''}
                                                                onChange={(e) => setReplyText(prev => ({ ...prev, [comment._id]: e.target.value }))}
                                                                placeholder="Write a reply…"
                                                                className="flex-1 bg-gray-800 border border-gray-700 text-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                                                onKeyDown={(e) => { if (e.key === 'Enter') handleReplySubmit(comment._id); }}
                                                            />
                                                            <button
                                                                onClick={() => handleReplySubmit(comment._id)}
                                                                disabled={submitting || !(replyText[comment._id] || '').trim()}
                                                                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition"
                                                            >
                                                                <FaPaperPlane size={12} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* AI ASSISTANT TAB */}
                        {activeTab === 'ai' && (
                            <div>
                                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                    🤖 <span>AI Lesson Assistant</span>
                                </h2>
                                <p className="text-gray-400 text-sm mb-4">
                                    Ask the AI any question about <strong className="text-white">{lesson?.title}</strong>.
                                </p>
                                {lessonId && (
                                    <LessonAssistant lessonId={lessonId} />
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LessonPage;
