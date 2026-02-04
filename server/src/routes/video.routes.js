import express from 'express';
import multer from 'multer';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { uploadFile, updateLessonVideo, getStreamUrl } from '../controllers/video.controller.js';

const router = express.Router();

// Configure Multer for temp storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './');
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'video-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
        cb(null, true);
    } else {
        cb(new Error('Not a video! Please upload only videos.'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024 // 100MB limit
    }
});

/**
 * ==============================
 * INSTRUCTOR ROUTES
 * ==============================
 */

// Upload a raw video file (Generic)
// Method: POST
// Full Path (when mounted at /api): /api/videos/upload
router.post(
    '/videos/upload',
    protect,
    authorize('instructor', 'admin'),
    upload.single('video'),
    uploadFile
);

// Update lesson with video 
// Method: PUT
// Full Path (when mounted at /api): /api/lessons/:id/video
router.put(
    '/lessons/:id/video',
    protect,
    authorize('instructor', 'admin'),
    upload.single('video'),
    updateLessonVideo
);


/**
 * ==============================
 * STUDENT ROUTES
 * ==============================
 */

// Get secure stream URL
// Method: GET
// Full Path (when mounted at /api): /api/videos/stream/:lessonId
router.get(
    '/videos/stream/:lessonId',
    protect,
    getStreamUrl
);

export default router;
