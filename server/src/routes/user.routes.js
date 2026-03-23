import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// All routes require authentication
router.use(protect);

/**
 * PUT /api/users/profile
 * Update name and bio
 */
router.put('/profile', async (req, res) => {
    try {
        const { name, bio } = req.body;
        if (!name || name.trim().length === 0) {
            return res.status(400).json({ success: false, message: 'Name is required' });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { name: name.trim(), bio: bio?.trim() || '' },
            { new: true, runValidators: true }
        ).select('-password -refreshTokens');

        res.status(200).json({ success: true, data: user });
    } catch (err) {
        console.error('Update profile error:', err);
        res.status(500).json({ success: false, message: 'Failed to update profile', error: err.message });
    }
});

/**
 * PUT /api/users/change-password
 * Change password (requires current password)
 */
router.put('/change-password', async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Current and new password are required' });
        }
        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: 'New password must be at least 8 characters' });
        }

        // Get user with password field
        const user = await User.findById(req.user._id).select('+password');
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Current password is incorrect' });
        }

        // Hash and save
        const hashed = await bcrypt.hash(newPassword, 12);
        await User.findByIdAndUpdate(req.user._id, { password: hashed });

        res.status(200).json({ success: true, message: 'Password changed successfully' });
    } catch (err) {
        console.error('Change password error:', err);
        res.status(500).json({ success: false, message: 'Failed to change password', error: err.message });
    }
});

export default router;
