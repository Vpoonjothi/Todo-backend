const AuditLog = require('../models/auditLogModel');
const AppError = require('../utils/AppError');

exports.getAllAuditLogs = async (req, res, next) => {
    try {
        // Only admins can view audit logs
        if (req.user.role !== 'ADMIN') {
            return next(new AppError('You do not have permission to view audit logs', 403));
        }

        const { userId, startDate, endDate, field } = req.query;

        let logs;

        if (userId) {
            logs = await AuditLog.getByUserId(userId);
        } else if (startDate && endDate) {
            logs = await AuditLog.getByDateRange(startDate, endDate);
        } else {
            logs = await AuditLog.getAll();
        }

        // Filter by field if provided
        if (field) {
            logs = logs.filter(log => log.field_name === field);
        }

        res.status(200).json({
            status: 'success',
            results: logs.length,
            data: {
                logs
            }
        });
    } catch (err) {
        next(err);
    }
};
