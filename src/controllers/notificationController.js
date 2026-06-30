const Notification = require('../models/notificationModel');
const AppError = require('../utils/AppError');

exports.getNotifications = async (req, res, next) => {
    try {
        const userId = req.employee ? req.employee.id : req.user.id;
        const userType = req.employee ? 'EMPLOYEE' : 'USER';

        const notifications = await Notification.getByUserId(userId, userType);
        
        res.status(200).json({
            status: 'success',
            data: { notifications }
        });
    } catch (err) {
        next(err);
    }
};

exports.markAsRead = async (req, res, next) => {
    try {
        await Notification.markAsRead(req.params.id);
        res.status(200).json({
            status: 'success',
            message: 'Notification marked as read'
        });
    } catch (err) {
        next(err);
    }
};

exports.markAllAsRead = async (req, res, next) => {
    try {
        const userId = req.employee ? req.employee.id : req.user.id;
        const userType = req.employee ? 'EMPLOYEE' : 'USER';

        await Notification.markAllAsRead(userId, userType);
        res.status(200).json({
            status: 'success',
            message: 'All notifications marked as read'
        });
    } catch (err) {
        next(err);
    }
};
