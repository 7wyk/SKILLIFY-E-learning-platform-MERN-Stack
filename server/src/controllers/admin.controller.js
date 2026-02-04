import User from '../models/User.js';
import Course from '../models/Course.js';


/**
 * ==============================
 * USER MANAGEMENT
 * ==============================
 */

/**
 * Get all users with pagination and filtering
 * GET /api/admin/users
 */
export const getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 10, role, search, status } = req.query;

        const query = {};

        // Filter by role
        if (role) {
            query.role = role;
        }

        // Filter by status (isActive)
        if (status) {
            query.isActive = status === 'active';
        }

        // Search by name or email
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const users = await User.find(query)
            .select('-password -refreshTokens')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await User.countDocuments(query);

        res.status(200).json({
            success: true,
            data: {
                users,
                totalPages: Math.ceil(count / limit),
                currentPage: page,
                totalUsers: count
            }
        });
    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users',
            error: error.message
        });
    }
};

/**
 * Update user role (e.g., student <-> instructor)
 * PUT /api/admin/users/:id/role
 */
export const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!['student', 'instructor', 'admin'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role provided'
            });
        }

        // Prevent modifying own role to avoid self-lockout
        if (id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot change your own role'
            });
        }

        const user = await User.findByIdAndUpdate(
            id,
            { role },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user,
            message: `User role updated to ${role}`
        });
    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user role',
            error: error.message
        });
    }
};

/**
 * Block or Unblock user (isActive status)
 * PUT /api/admin/users/:id/status
 */
export const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body; // true = active, false = blocked

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isActive must be a boolean'
            });
        }

        // Prevent blocking self
        if (id === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot block yourself'
            });
        }

        const user = await User.findByIdAndUpdate(
            id,
            { isActive },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user,
            message: `User ${isActive ? 'unblocked' : 'blocked'} successfully`
        });
    } catch (error) {
        console.error('Update user status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user status',
            error: error.message
        });
    }
};

/**
 * ==============================
 * INSTRUCTOR APPROVAL SYSTEM
 * ==============================
 */

/**
 * Get pending instructor applications
 * GET /api/admin/instructors/pending
 * NOTE: Assuming 'instructorApproved' field is used and role='instructor' requires approval
 * OR user applies and waits. Based on schema, 'instructorApproved' defaults to false.
 * We'll look for users who want to be instructors but aren't approved yet?
 * Or existing instructors who are not approved?
 * Let's assume users with role 'instructor' but instructorApproved=false are pending.
 */
export const getPendingInstructors = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;

        const query = {
            role: 'instructor',
            instructorApproved: false
        };

        const instructors = await User.find(query)
            .select('-password -refreshTokens')
            .sort({ createdAt: 1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await User.countDocuments(query);

        res.status(200).json({
            success: true,
            data: {
                instructors,
                totalPages: Math.ceil(count / limit),
                totalPending: count
            }
        });
    } catch (error) {
        console.error('Get pending instructors error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch pending instructors',
            error: error.message
        });
    }
};

/**
 * Approve instructor application
 * POST /api/admin/instructors/:id/approve
 */
export const approveInstructor = async (req, res) => {
    try {
        const { id } = req.params;

        const instructor = await User.findByIdAndUpdate(
            id,
            { instructorApproved: true },
            { new: true }
        ).select('-password');

        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Ideally send email notification here
        // await emailService.sendInstructorApprovalEmail(instructor.email, instructor.name);

        res.status(200).json({
            success: true,
            message: 'Instructor approved successfully',
            data: instructor
        });
    } catch (error) {
        console.error('Approve instructor error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve instructor',
            error: error.message
        });
    }
};

/**
 * Reject instructor application
 * POST /api/admin/instructors/:id/reject
 */
export const rejectInstructor = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        // Revert role to student? Or just keep unapproved?
        // Let's revert to student for clarity.
        const user = await User.findByIdAndUpdate(
            id,
            {
                role: 'student',
                instructorApproved: false
            },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Ideally send email notification here
        // await emailService.sendInstructorRejectionEmail(user.email, user.name, reason);

        res.status(200).json({
            success: true,
            message: 'Instructor application rejected',
            data: user
        });
    } catch (error) {
        console.error('Reject instructor error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject instructor',
            error: error.message
        });
    }
};

/**
 * ==============================
 * COURSE MODERATION
 * ==============================
 */

/**
 * Get all courses with detailed filters
 * GET /api/admin/courses
 */
export const getAllCourses = async (req, res) => {
    try {
        const { page = 1, limit = 10, status, search, category } = req.query;

        const query = {};

        if (status) query.status = status;
        if (category) query.category = category;
        if (search) {
            query.title = { $regex: search, $options: 'i' };
        }

        const courses = await Course.find(query)
            .populate('instructor', 'name email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Course.countDocuments(query);

        res.status(200).json({
            success: true,
            data: {
                courses,
                totalPages: Math.ceil(count / limit),
                totalCourses: count
            }
        });
    } catch (error) {
        console.error('Get all courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses',
            error: error.message
        });
    }
};

/**
 * Unpublish/Publish course (Moderation)
 * PUT /api/admin/courses/:id/unpublish
 */
export const toggleCourseStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // 'published' or 'draft' (effectively unpublish)

        if (!['published', 'draft'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Use "published" or "draft".'
            });
        }

        const course = await Course.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        res.status(200).json({
            success: true,
            message: `Course marked as ${status}`,
            data: course
        });
    } catch (error) {
        console.error('Toggle course status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update course status',
            error: error.message
        });
    }
};

/**
 * Delete course (Force delete by Admin)
 * DELETE /api/admin/courses/:id
 */
export const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params;

        const course = await Course.findByIdAndDelete(id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully'
        });
    } catch (error) {
        console.error('Delete course error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete course',
            error: error.message
        });
    }
};
