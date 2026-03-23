import { v2 as cloudinary } from 'cloudinary';
import config from '../config/config.js';

// Configure Cloudinary
cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
});

// Fail early with a clear message instead of a generic provider error
const isConfigured = () =>
    Boolean(
        config.cloudinary.cloudName &&
        config.cloudinary.apiKey &&
        config.cloudinary.apiSecret
    );

/**
 * Upload video to Cloudinary
 * @param {String} filePath - Local file path or buffer
 * @param {Object} options - Upload options
 * @returns {Object} Upload result
 */
export const uploadVideo = async (filePath, options = {}) => {
    if (!isConfigured()) {
        throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.');
    }

    try {
        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'video',
            folder: 'skillify/lessons',
            type: 'authenticated', // Make video private/authenticated
            use_filename: true,
            unique_filename: true,
            ...options,
        });

        return {
            url: result.secure_url,
            publicId: result.public_id,
            duration: result.duration,
            format: result.format,
        };
    } catch (error) {
        console.error('Video upload error:', error);
        throw new Error('Failed to upload video');
    }
};

/**
 * Upload image to Cloudinary
 * @param {String} filePath - Local file path or buffer
 * @param {Object} options - Upload options
 * @returns {Object} Upload result
 */
export const uploadImage = async (filePath, options = {}) => {
    if (!isConfigured()) {
        throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.');
    }

    try {
        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'image',
            folder: 'skillify/images',
            transformation: [
                { width: 800, height: 450, crop: 'fill' },
                { quality: 'auto' },
            ],
            ...options,
        });

        return {
            url: result.secure_url,
            publicId: result.public_id,
        };
    } catch (error) {
        console.error('Image upload error:', error);
        throw new Error('Failed to upload image');
    }
};

/**
 * Delete file from Cloudinary
 * @param {String} publicId - Cloudinary public ID
 * @param {String} resourceType - 'image' or 'video'
 * @returns {Object} Deletion result
 */
export const deleteFile = async (publicId, resourceType = 'image') => {
    try {
        const result = await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
            type: resourceType === 'video' ? 'authenticated' : 'upload', // Match upload type
        });
        return result;
    } catch (error) {
        console.error('File deletion error:', error);
        throw new Error('Failed to delete file');
    }
};

/**
 * Generate signed URL for secure video access
 * @param {String} publicId - Cloudinary public ID
 * @param {Number} expiresIn - Expiration time in seconds (default: 1 hour)
 * @returns {String} Signed URL
 */
export const generateSignedUrl = (publicId, expiresIn = 3600) => {
    try {
        const timestamp = Math.floor(Date.now() / 1000) + expiresIn;

        const signedUrl = cloudinary.url(publicId, {
            resource_type: 'video',
            type: 'authenticated',
            format: 'mp4', // Force format for player compatibility
            sign_url: true,
            expires_at: timestamp,
        });

        return signedUrl;
    } catch (error) {
        console.error('Signed URL generation error:', error);
        throw new Error('Failed to generate signed URL');
    }
};

/**
 * Get video metadata
 * @param {String} publicId - Cloudinary public ID
 * @returns {Object} Video metadata
 */
export const getVideoMetadata = async (publicId) => {
    try {
        const result = await cloudinary.api.resource(publicId, {
            resource_type: 'video',
        });

        return {
            duration: result.duration,
            format: result.format,
            width: result.width,
            height: result.height,
            size: result.bytes,
        };
    } catch (error) {
        console.error('Get video metadata error:', error);
        throw new Error('Failed to get video metadata');
    }
};

export default {
    uploadVideo,
    uploadImage,
    deleteFile,
    generateSignedUrl,
    getVideoMetadata,
};
