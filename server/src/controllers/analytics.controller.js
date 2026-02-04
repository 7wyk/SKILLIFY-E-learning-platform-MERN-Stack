import Course from '../models/Course.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import Progress from '../models/Progress.js';

/**
 * Get instructor analytics
 * GET /api/analytics/instructor
 */
export const getInstructorAnalytics = async (req, res) => {
    try {
        const userId = req.user._id;

        // Fetch all courses by this instructor
        const courses = await Course.find({ instructor: userId });

        let totalStudents = 0;
        let totalRevenue = 0;
        let totalCourses = courses.length;
        let publishedCourses = 0;

        const courseAnalytics = courses.map(course => {
            const revenue = course.enrollmentCount * course.price;
            totalStudents += course.enrollmentCount;
            totalRevenue += revenue;

            if (course.status === 'published') {
                publishedCourses++;
            }

            return {
                _id: course._id,
                title: course.title,
                enrollmentCount: course.enrollmentCount,
                price: course.price,
                revenue,
                status: course.status
            };
        });

        // Calculate average rating across all courses
        // Note: Course model has rating.average. We can aggregate.
        // For simple MVP avoid complex aggregation pipeline if not needed.

        // Sort best performing courses
        const topCourses = [...courseAnalytics].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

        res.status(200).json({
            success: true,
            data: {
                totalStudents,
                totalRevenue,
                totalCourses,
                publishedCourses,
                topCourses,
                // optional: recent enrollments if we tracked them separately with dates
            }
        });

    } catch (error) {
        console.error('Get instructor analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get analytics',
            error: error.message,
        });
    }
};

/**
 * Get admin overview analytics
 * GET /api/analytics/admin/overview
 */
export const getAdminOverview = async (req, res) => {
    try {
        // User statistics
        const totalUsers = await User.countDocuments();
        const students = await User.countDocuments({ role: 'student' });
        const instructors = await User.countDocuments({ role: 'instructor' });
        const admins = await User.countDocuments({ role: 'admin' });

        // User growth (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);

        const monthlyGrowth = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });
        const weeklyGrowth = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });
        const dailyGrowth = await User.countDocuments({ createdAt: { $gte: oneDayAgo } });

        // Revenue statistics
        const revenueStats = await Payment.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' },
                }
            }
        ]);

        const thisMonthStart = new Date();
        thisMonthStart.setDate(1);
        thisMonthStart.setHours(0, 0, 0, 0);

        const lastMonthStart = new Date(thisMonthStart);
        lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

        const thisMonthRevenue = await Payment.aggregate([
            {
                $match: {
                    status: 'completed',
                    paidAt: { $gte: thisMonthStart }
                }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const lastMonthRevenue = await Payment.aggregate([
            {
                $match: {
                    status: 'completed',
                    paidAt: { $gte: lastMonthStart, $lt: thisMonthStart }
                }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const totalRevenue = revenueStats[0]?.total || 0;
        const thisMonth = thisMonthRevenue[0]?.total || 0;
        const lastMonth = lastMonthRevenue[0]?.total || 0;
        const revenueGrowth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth * 100).toFixed(2) : 0;

        // Course statistics
        const totalCourses = await Course.countDocuments();
        const publishedCourses = await Course.countDocuments({ status: 'published' });
        const draftCourses = await Course.countDocuments({ status: 'draft' });

        // Enrollment statistics (using User.enrolledCourses)
        const enrollmentStats = await User.aggregate([
            { $match: { role: 'student' } },
            { $project: { enrollmentCount: { $size: '$enrolledCourses' } } },
            {
                $group: {
                    _id: null,
                    totalEnrollments: { $sum: '$enrollmentCount' }
                }
            }
        ]);

        const totalEnrollments = enrollmentStats[0]?.totalEnrollments || 0;

        // Active subscriptions
        const activeSubscriptions = await Subscription.countDocuments({ status: 'active' });
        const monthlySubscriptions = await Subscription.countDocuments({ status: 'active', plan: 'monthly' });
        const yearlySubscriptions = await Subscription.countDocuments({ status: 'active', plan: 'yearly' });

        res.status(200).json({
            success: true,
            data: {
                users: {
                    total: totalUsers,
                    students,
                    instructors,
                    admins,
                    growth: {
                        daily: dailyGrowth,
                        weekly: weeklyGrowth,
                        monthly: monthlyGrowth
                    }
                },
                revenue: {
                    total: totalRevenue,
                    thisMonth,
                    lastMonth,
                    growth: parseFloat(revenueGrowth)
                },
                courses: {
                    total: totalCourses,
                    published: publishedCourses,
                    draft: draftCourses
                },
                enrollments: {
                    total: totalEnrollments
                },
                subscriptions: {
                    active: activeSubscriptions,
                    monthly: monthlySubscriptions,
                    yearly: yearlySubscriptions
                }
            }
        });

    } catch (error) {
        console.error('Get admin overview error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get admin analytics',
            error: error.message,
        });
    }
};

/**
 * Get admin revenue analytics
 * GET /api/analytics/admin/revenue
 */
export const getAdminRevenue = async (req, res) => {
    try {
        // Revenue by month (last 12 months)
        const twelveMonthsAgo = new Date();
        twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

        const monthlyRevenue = await Payment.aggregate([
            {
                $match: {
                    status: 'completed',
                    paidAt: { $gte: twelveMonthsAgo }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
                    revenue: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Revenue by type
        const revenueByType = await Payment.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: '$type',
                    revenue: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ]);

        // Top earning courses
        const topCourses = await Payment.aggregate([
            { $match: { status: 'completed', type: 'course' } },
            {
                $group: {
                    _id: '$course',
                    revenue: { $sum: '$amount' },
                    enrollments: { $sum: 1 }
                }
            },
            { $sort: { revenue: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'courses',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'courseInfo'
                }
            },
            { $unwind: '$courseInfo' },
            {
                $project: {
                    _id: 1,
                    title: '$courseInfo.title',
                    revenue: 1,
                    enrollments: 1
                }
            }
        ]);

        // Top earning instructors
        const topInstructors = await Course.aggregate([
            {
                $group: {
                    _id: '$instructor',
                    totalRevenue: { $sum: { $multiply: ['$enrollmentCount', '$price'] } },
                    totalStudents: { $sum: '$enrollmentCount' },
                    courseCount: { $sum: 1 }
                }
            },
            { $sort: { totalRevenue: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'instructorInfo'
                }
            },
            { $unwind: '$instructorInfo' },
            {
                $project: {
                    _id: 1,
                    name: '$instructorInfo.name',
                    email: '$instructorInfo.email',
                    totalRevenue: 1,
                    totalStudents: 1,
                    courseCount: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                monthlyRevenue,
                revenueByType,
                topCourses,
                topInstructors
            }
        });

    } catch (error) {
        console.error('Get admin revenue error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get revenue analytics',
            error: error.message,
        });
    }
};

/**
 * Get admin user analytics
 * GET /api/analytics/admin/users
 */
export const getAdminUsers = async (req, res) => {
    try {
        // User registration trends (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const registrationTrends = await User.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // User distribution by role
        const usersByRole = await User.aggregate([
            {
                $group: {
                    _id: '$role',
                    count: { $sum: 1 }
                }
            }
        ]);

        // Most active students (by enrolled courses)
        const activeStudents = await User.aggregate([
            { $match: { role: 'student' } },
            {
                $project: {
                    name: 1,
                    email: 1,
                    enrolledCount: { $size: '$enrolledCourses' },
                    createdAt: 1
                }
            },
            { $sort: { enrolledCount: -1 } },
            { $limit: 10 }
        ]);

        // Instructor statistics
        const instructorStats = await User.aggregate([
            { $match: { role: 'instructor' } },
            {
                $lookup: {
                    from: 'courses',
                    localField: '_id',
                    foreignField: 'instructor',
                    as: 'courses'
                }
            },
            {
                $project: {
                    name: 1,
                    email: 1,
                    courseCount: { $size: '$courses' },
                    createdAt: 1
                }
            },
            { $sort: { courseCount: -1 } },
            { $limit: 10 }
        ]);

        res.status(200).json({
            success: true,
            data: {
                registrationTrends,
                usersByRole,
                activeStudents,
                topInstructors: instructorStats
            }
        });

    } catch (error) {
        console.error('Get admin users error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get user analytics',
            error: error.message,
        });
    }
};

/**
 * Get admin course analytics
 * GET /api/analytics/admin/courses
 */
export const getAdminCourses = async (req, res) => {
    try {
        // Course statistics by category
        const coursesByCategory = await Course.aggregate([
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 },
                    avgPrice: { $avg: '$price' },
                    totalEnrollments: { $sum: '$enrollmentCount' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        // Most popular courses (by enrollment)
        const popularCourses = await Course.find()
            .sort({ enrollmentCount: -1 })
            .limit(10)
            .select('title enrollmentCount price rating category instructor')
            .populate('instructor', 'name email');

        // Course completion rates
        const completionRates = await Progress.aggregate([
            {
                $group: {
                    _id: '$course',
                    avgCompletion: { $avg: '$completionPercentage' },
                    totalStudents: { $sum: 1 },
                    completedCount: {
                        $sum: { $cond: ['$isCompleted', 1, 0] }
                    }
                }
            },
            {
                $project: {
                    avgCompletion: { $round: ['$avgCompletion', 2] },
                    totalStudents: 1,
                    completedCount: 1,
                    completionRate: {
                        $round: [
                            { $multiply: [{ $divide: ['$completedCount', '$totalStudents'] }, 100] },
                            2
                        ]
                    }
                }
            },
            { $sort: { completionRate: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'courses',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'courseInfo'
                }
            },
            { $unwind: '$courseInfo' },
            {
                $project: {
                    title: '$courseInfo.title',
                    avgCompletion: 1,
                    totalStudents: 1,
                    completedCount: 1,
                    completionRate: 1
                }
            }
        ]);

        // Recent courses
        const recentCourses = await Course.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .select('title status enrollmentCount price createdAt instructor')
            .populate('instructor', 'name');

        res.status(200).json({
            success: true,
            data: {
                coursesByCategory,
                popularCourses,
                completionRates,
                recentCourses
            }
        });

    } catch (error) {
        console.error('Get admin courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get course analytics',
            error: error.message,
        });
    }
};

/**
 * Get student overview analytics
 * GET /api/analytics/student/overview
 */
export const getStudentOverview = async (req, res) => {
    try {
        const userId = req.user._id;

        // Get user with enrolled courses
        const user = await User.findById(userId).select('enrolledCourses learningStreak');

        const enrolledCount = user.enrolledCourses.length;

        // Get progress for all enrolled courses
        const progressData = await Progress.find({
            user: userId,
            course: { $in: user.enrolledCourses }
        }).populate('course', 'title thumbnail');

        const completedCourses = progressData.filter(p => p.isCompleted).length;
        const inProgress = enrolledCount - completedCourses;

        // Calculate total learning time and average quiz score
        let totalLearningTime = 0;
        let totalQuizScore = 0;
        let quizCount = 0;
        let certificatesEarned = 0;

        progressData.forEach(progress => {
            // Assuming we track time in Progress model (would need to be added)
            // For now, estimate based on completed lessons
            totalLearningTime += progress.completedLessons.length * 15; // 15 min per lesson estimate

            // Calculate average quiz score
            progress.quizScores.forEach(quiz => {
                if (quiz.passed) {
                    totalQuizScore += quiz.percentage;
                    quizCount++;
                }
            });

            if (progress.isCompleted) {
                certificatesEarned++;
            }
        });

        const averageQuizScore = quizCount > 0 ? Math.round(totalQuizScore / quizCount) : 0;

        // Get recent activity (last 5 progress updates)
        const recentProgress = await Progress.find({ user: userId })
            .sort({ lastAccessed: -1 })
            .limit(5)
            .populate('course', 'title');

        const recentActivity = recentProgress.map(p => ({
            course: p.course?.title,
            lastAccessed: p.lastAccessed,
            progress: p.completionPercentage
        }));

        res.status(200).json({
            success: true,
            data: {
                enrolledCourses: enrolledCount,
                completedCourses,
                inProgress,
                totalLearningTime, // in minutes
                learningStreak: user.learningStreak || 0,
                certificatesEarned,
                averageQuizScore,
                recentActivity
            }
        });

    } catch (error) {
        console.error('Get student overview error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get student analytics',
            error: error.message,
        });
    }
};

/**
 * Get student progress analytics
 * GET /api/analytics/student/progress
 */
export const getStudentProgress = async (req, res) => {
    try {
        const userId = req.user._id;

        // Get detailed progress for all courses
        const progressData = await Progress.find({ user: userId })
            .populate('course', 'title thumbnail instructor')
            .populate({
                path: 'course',
                populate: {
                    path: 'instructor',
                    select: 'name'
                }
            })
            .sort({ lastAccessed: -1 });

        const progressByCourse = progressData.map(progress => ({
            courseId: progress.course._id,
            courseTitle: progress.course.title,
            courseThumbnail: progress.course.thumbnail,
            instructor: progress.course.instructor?.name,
            completionPercentage: progress.completionPercentage,
            completedLessons: progress.completedLessons.length,
            quizzesPassed: progress.quizScores.filter(q => q.passed).length,
            totalQuizzes: progress.quizScores.length,
            isCompleted: progress.isCompleted,
            lastAccessed: progress.lastAccessed,
            completedAt: progress.completedAt
        }));

        res.status(200).json({
            success: true,
            count: progressByCourse.length,
            data: progressByCourse
        });

    } catch (error) {
        console.error('Get student progress error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get student progress',
            error: error.message,
        });
    }
};

/**
 * Get student achievements
 * GET /api/analytics/student/achievements
 */
export const getStudentAchievements = async (req, res) => {
    try {
        const userId = req.user._id;

        const user = await User.findById(userId).select('enrolledCourses learningStreak createdAt');
        const progressData = await Progress.find({ user: userId });

        const achievements = [];

        // Completed courses milestone
        const completedCount = progressData.filter(p => p.isCompleted).length;
        if (completedCount >= 1) achievements.push({ name: 'First Course Complete', icon: '🎓', unlocked: true });
        if (completedCount >= 5) achievements.push({ name: '5 Courses Master', icon: '🏆', unlocked: true });
        if (completedCount >= 10) achievements.push({ name: '10 Courses Expert', icon: '👑', unlocked: true });

        // Learning streak
        if (user.learningStreak >= 7) achievements.push({ name: '7 Day Streak', icon: '🔥', unlocked: true });
        if (user.learningStreak >= 30) achievements.push({ name: '30 Day Streak', icon: '⚡', unlocked: true });

        // Quiz performance
        let perfectQuizzes = 0;
        progressData.forEach(progress => {
            progress.quizScores.forEach(quiz => {
                if (quiz.percentage === 100) perfectQuizzes++;
            });
        });
        if (perfectQuizzes >= 1) achievements.push({ name: 'Perfect Score', icon: '💯', unlocked: true });
        if (perfectQuizzes >= 5) achievements.push({ name: 'Quiz Master', icon: '🎯', unlocked: true });

        // Enrollment milestones
        if (user.enrolledCourses.length >= 5) achievements.push({ name: 'Eager Learner', icon: '📚', unlocked: true });
        if (user.enrolledCourses.length >= 10) achievements.push({ name: 'Knowledge Seeker', icon: '🔍', unlocked: true });

        res.status(200).json({
            success: true,
            data: {
                achievements,
                stats: {
                    completedCourses: completedCount,
                    learningStreak: user.learningStreak,
                    perfectQuizzes,
                    totalEnrolled: user.enrolledCourses.length
                }
            }
        });

    } catch (error) {
        console.error('Get student achievements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get achievements',
            error: error.message,
        });
    }
};

/**
 * Get course overview analytics
 * GET /api/analytics/course/:courseId/overview
 */
export const getCourseOverview = async (req, res) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findById(courseId)
            .populate('instructor', 'name email')
            .populate('lessons')
            .populate('quizzes');

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Get progress statistics
        const progressStats = await Progress.aggregate([
            { $match: { course: course._id } },
            {
                $group: {
                    _id: null,
                    avgCompletion: { $avg: '$completionPercentage' },
                    totalStudents: { $sum: 1 },
                    completedCount: { $sum: { $cond: ['$isCompleted', 1, 0] } }
                }
            }
        ]);

        const stats = progressStats[0] || { avgCompletion: 0, totalStudents: 0, completedCount: 0 };
        const completionRate = stats.totalStudents > 0
            ? Math.round((stats.completedCount / stats.totalStudents) * 100)
            : 0;

        res.status(200).json({
            success: true,
            data: {
                course: {
                    _id: course._id,
                    title: course.title,
                    instructor: course.instructor,
                    enrollmentCount: course.enrollmentCount,
                    price: course.price,
                    rating: course.rating,
                    status: course.status
                },
                stats: {
                    totalEnrollments: course.enrollmentCount,
                    activeStudents: stats.totalStudents,
                    completedStudents: stats.completedCount,
                    averageProgress: Math.round(stats.avgCompletion),
                    completionRate,
                    totalLessons: course.lessons.length,
                    totalQuizzes: course.quizzes.length
                }
            }
        });

    } catch (error) {
        console.error('Get course overview error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get course overview',
            error: error.message,
        });
    }
};

/**
 * Get course engagement analytics
 * GET /api/analytics/course/:courseId/engagement
 */
export const getCourseEngagement = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user._id;

        // Verify instructor owns this course (or is admin)
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this course analytics'
            });
        }

        // Get student engagement data
        const engagementData = await Progress.find({ course: courseId })
            .populate('user', 'name email')
            .sort({ lastAccessed: -1 });

        const students = engagementData.map(progress => ({
            studentId: progress.user._id,
            studentName: progress.user.name,
            studentEmail: progress.user.email,
            progress: progress.completionPercentage,
            completedLessons: progress.completedLessons.length,
            quizzesTaken: progress.quizScores.length,
            quizzesPassed: progress.quizScores.filter(q => q.passed).length,
            lastAccessed: progress.lastAccessed,
            isCompleted: progress.isCompleted
        }));

        // Calculate engagement metrics
        const activeStudents = engagementData.filter(p => {
            const daysSinceAccess = (Date.now() - new Date(p.lastAccessed)) / (1000 * 60 * 60 * 24);
            return daysSinceAccess <= 7;
        }).length;

        const atRiskStudents = engagementData.filter(p => {
            const daysSinceAccess = (Date.now() - new Date(p.lastAccessed)) / (1000 * 60 * 60 * 24);
            return daysSinceAccess > 14 && !p.isCompleted;
        }).length;

        res.status(200).json({
            success: true,
            data: {
                students,
                metrics: {
                    totalStudents: students.length,
                    activeStudents,
                    atRiskStudents,
                    completedStudents: students.filter(s => s.isCompleted).length
                }
            }
        });

    } catch (error) {
        console.error('Get course engagement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get course engagement',
            error: error.message,
        });
    }
};

/**
 * Get course performance analytics
 * GET /api/analytics/course/:courseId/performance
 */
export const getCoursePerformance = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user._id;

        // Verify instructor owns this course (or is admin)
        const course = await Course.findById(courseId).populate('lessons quizzes');
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        if (req.user.role !== 'admin' && course.instructor.toString() !== userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this course analytics'
            });
        }

        // Get quiz performance
        const quizPerformance = await Progress.aggregate([
            { $match: { course: course._id } },
            { $unwind: '$quizScores' },
            {
                $group: {
                    _id: '$quizScores.quiz',
                    avgScore: { $avg: '$quizScores.percentage' },
                    passRate: {
                        $avg: { $cond: ['$quizScores.passed', 100, 0] }
                    },
                    attempts: { $sum: 1 }
                }
            }
        ]);

        // Get lesson completion rates
        const lessonCompletion = await Progress.aggregate([
            { $match: { course: course._id } },
            { $unwind: '$completedLessons' },
            {
                $group: {
                    _id: '$completedLessons',
                    completionCount: { $sum: 1 }
                }
            }
        ]);

        const totalStudents = await Progress.countDocuments({ course: courseId });

        const lessonStats = lessonCompletion.map(stat => ({
            lessonId: stat._id,
            completionCount: stat.completionCount,
            completionRate: totalStudents > 0
                ? Math.round((stat.completionCount / totalStudents) * 100)
                : 0
        }));

        res.status(200).json({
            success: true,
            data: {
                quizPerformance: quizPerformance.map(q => ({
                    quizId: q._id,
                    averageScore: Math.round(q.avgScore),
                    passRate: Math.round(q.passRate),
                    totalAttempts: q.attempts
                })),
                lessonCompletion: lessonStats,
                overallMetrics: {
                    totalStudents,
                    averageRating: course.rating?.average || 0,
                    totalRatings: course.rating?.count || 0
                }
            }
        });

    } catch (error) {
        console.error('Get course performance error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get course performance',
            error: error.message,
        });
    }
};

