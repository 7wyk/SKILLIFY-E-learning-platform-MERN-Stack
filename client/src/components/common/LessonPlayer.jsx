import { useState, useEffect } from 'react';
import { FaTimes } from 'react-icons/fa';
import api from '../../services/api';
import { toast } from 'react-hot-toast';

const LessonPlayer = ({ lessonId, courseId, onClose, onComplete }) => {
    const [videoUrl, setVideoUrl] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchVideoUrl = async () => {
            // ... existing fetch logic
            try {
                const response = await api.get(
                    `/lessons/${lessonId}/access`,
                    { withCredentials: true }
                );

                if (response.data.success) {
                    setVideoUrl(response.data.data.videoUrl);
                }
            } catch (error) {
                console.error('Failed to load video:', error);
                toast.error(error.response?.data?.message || 'Failed to load video');
            } finally {
                setLoading(false);
            }
        };

        if (lessonId) {
            fetchVideoUrl();
        }
    }, [lessonId]);

    const handleVideoEnded = async () => {
        if (!courseId) return;
        try {
            await api.post(
                `/progress/${courseId}/lessons/${lessonId}/complete`,
                {},
                { withCredentials: true }
            );
            toast.success('Lesson completed!');
            if (onComplete) onComplete();
        } catch (error) {
            console.error('Failed to update progress:', error);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90">
            <div className="relative w-full max-w-4xl bg-black rounded-lg overflow-hidden shadow-2xl">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-10 text-white hover:text-gray-300 transition-colors"
                >
                    <FaTimes className="text-2xl" />
                </button>

                <div className="aspect-video w-full bg-black flex items-center justify-center">
                    {loading ? (
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
                    ) : videoUrl ? (
                        <video
                            className="w-full h-full"
                            controls
                            autoPlay
                            controlsList="nodownload"
                            onEnded={handleVideoEnded}
                        >
                            <source src={videoUrl} type="video/mp4" />
                            Your browser does not support the video tag.
                        </video>
                    ) : (
                        <div className="text-white text-center p-8">
                            <p className="text-xl mb-2">Video Unavailable</p>
                            <p className="text-gray-400">The video for this lesson could not be loaded.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LessonPlayer;
