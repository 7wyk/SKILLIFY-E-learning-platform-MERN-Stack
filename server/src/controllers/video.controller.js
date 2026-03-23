import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import { uploadVideo, generateSignedUrl, deleteVideo } from '../services/video.service.js';

/**
 * Upload a video file (generic upload)
 * POST /api/videos/upload
 */
export const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }

        const result = await uploadVideo(req.file.path);

        res.status(200).json({
            success: true,
            data: {
                publicId: result.public_id,
                url: result.secure_url, // Note: This is an authenticated URL, not playable directly without signature if type is 'authenticated'
                duration: result.duration,
                format: result.format
            }
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * Update a lesson with a video
 * PUT /api/lessons/:id/video
 */
export const updateLessonVideo = async (req, res) => {
    try {
        const { id } = req.params;
        const { publicId, duration } = req.body; // Expecting Cloudinary metadata provided by frontend after separate upload OR handled here

        // OR if this route handles the file directly:
        let videoData = {};
        if (req.file) {
            const result = await uploadVideo(req.file.path);
            videoData = {
                videoUrl: result.public_id, // Storing Public ID for security (best practice for signed URLs)
                duration: result.duration || 0
            };
        } else if (publicId) {
            videoData = {
                videoUrl: publicId,
                duration: duration || 0
            }
        } else {
            return res.status(400).json({ success: false, message: 'No video data provided' });
        }

        // Verify ownership via Course
        const lesson = await Lesson.findById(id);
        if (!lesson) {
            return res.status(404).json({ success: false, message: 'Lesson not found' });
        }

        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({ success: false, message: 'Course associated with lesson not found' });
        }

        // Any instructor or admin can update lesson videos
        if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to update this lesson' });
        }

        // Delete old video if exists and acts like a public_id
        if (lesson.videoUrl && !lesson.videoUrl.startsWith('http')) {
            // Assume it's a public_id if it's not a URL
            // Fire and forget delete
            deleteVideo(lesson.videoUrl);
        }

        lesson.videoUrl = videoData.videoUrl;
        if (videoData.duration) lesson.duration = videoData.duration; // Assuming Lesson has duration, if not, it won't save if schema forbids (but schema usually strict)

        await lesson.save();

        res.status(200).json({
            success: true,
            data: lesson,
            message: 'Lesson video updated successfully'
        });

    } catch (error) {
        console.error('Update lesson video error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

/**
 * Get signed stream URL for a lesson
 * GET /api/videos/stream/:lessonId
 */
export const getStreamUrl = async (req, res) => {
    try {
        const { lessonId } = req.params;

        const lesson = await Lesson.findById(lessonId);
        if (!lesson || !lesson.videoUrl) {
            return res.status(404).json({ success: false, message: 'Video not found' });
        }

        // 1. Verify Authentication (Middleware does this)

        // 2. Verify Enrollment
        // User must be enrolled in the course that contains this lesson
        // OR User is the instructor of the course
        // OR User is admin

        const course = await Course.findById(lesson.course);
        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found' });
        }

        const isAdmin = req.user.role === 'admin';
        const isInstructor = course.instructor.toString() === req.user._id.toString();
        // Check enrollment (assuming User model has enrolledCourses array of IDs)
        const isEnrolled = req.user.enrolledCourses && req.user.enrolledCourses.some(cId => cId.toString() === course._id.toString());

        if (!isAdmin && !isInstructor && !isEnrolled) {
            return res.status(403).json({ success: false, message: 'You must be enrolled to watch this lesson' });
        }

        // 3. Generate Signed URL
        // If videoUrl is a full URL (legacy), return it. If it's a public_id (new secure way), sign it.
        let streamUrl = lesson.videoUrl;
        if (!lesson.videoUrl.startsWith('http')) {
            streamUrl = generateSignedUrl(lesson.videoUrl);
        }

        res.status(200).json({
            success: true,
            data: {
                streamUrl
            }
        });

    } catch (error) {
        console.error('Stream URL error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};
