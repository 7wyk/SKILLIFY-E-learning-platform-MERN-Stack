/**
 * Role-Based Access Control Middleware
 * Restricts access to routes based on user roles
 */

/**
 * Check if user has required role(s)
 * @param  {...string} allowedRoles - Roles that can access the route
 */
export const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.',
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
            });
        }

        next();
    };
};

/**
 * Admin only access
 */
export const adminOnly = requireRole('admin');

/**
 * Instructor only access (also checks if approved)
 */
export const instructorOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required.',
        });
    }

    if (req.user.role !== 'instructor') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Instructor role required.',
        });
    }

    if (!req.user.instructorApproved) {
        return res.status(403).json({
            success: false,
            message: 'Your instructor account is pending approval.',
        });
    }

    next();
};

/**
 * Student only access
 */
export const studentOnly = requireRole('student');

/**
 * Check if user is the owner of a resource
 * @param {Function} getOwnerId - Function to extract owner ID from request
 */
export const isOwner = (getOwnerId) => {
    return (req, res, next) => {
        const ownerId = getOwnerId(req);

        if (!ownerId) {
            return res.status(400).json({
                success: false,
                message: 'Resource owner not found.',
            });
        }

        if (req.user._id.toString() !== ownerId.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only access your own resources.',
            });
        }

        next();
    };
};
