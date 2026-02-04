import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a video file to Cloudinary with 'authenticated' access type
 * @param {string} filePath - Path to the local file
 * @returns {Promise<Object>} - Cloudinary upload result
 */
export const uploadVideo = async (filePath) => {
    try {
        if (!filePath) throw new Error('No file provided');

        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'video',
            type: 'authenticated', // Access control: Requires signed URL
            folder: 'skillify/lessons',
            eager: [
                { width: 720, crop: 'scale', format: 'mp4' }, // Standardize to 720p
            ],
            eager_async: true,
        });

        // Clean up local file
        fs.unlinkSync(filePath);

        return result;
    } catch (error) {
        // Clean up even if error
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        throw new Error(`Cloudinary Upload Failed: ${error.message}`);
    }
};

/**
 * Generate a signed URL for video streaming
 * @param {string} publicId - Cloudinary Public ID of the video
 * @returns {string} - Signed URL with expiration
 */
export const generateSignedUrl = (publicId) => {
    try {
        // URL is valid for 1 hour (3600 seconds)
        const url = cloudinary.url(publicId, {
            resource_type: 'video',
            type: 'authenticated',
            sign_url: true,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
        });
        return url;
    } catch (error) {
        throw new Error(`Signed URL Generation Failed: ${error.message}`);
    }
};

/**
 * Delete a video from Cloudinary
 * @param {string} publicId - Cloudinary Public ID
 */
export const deleteVideo = async (publicId) => {
    try {
        await cloudinary.uploader.destroy(publicId, {
            resource_type: 'video',
            type: 'authenticated'
        });
    } catch (error) {
        console.error('Cloudinary Delete Error:', error);
    }
};
