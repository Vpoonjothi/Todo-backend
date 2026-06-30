const Appointment = require('../models/appointmentModel');
const AppError = require('../utils/AppError');

exports.getAppointments = async (req, res, next) => {
    try {
        const filters = {
            startDate: req.query.startDate,
            endDate: req.query.endDate,
            status: req.query.status
        };

        // RBAC
        if (req.user.role === 'ADMIN') {
            // Admin can see all, or filter by specific user
            if (req.query.userId) {
                filters.userId = req.query.userId;
            }
        } else {
            // Regular user sees ONLY their own
            filters.userId = req.user.id;
        }

        const appointments = await Appointment.getAll(filters);

        res.status(200).json({
            status: 'success',
            results: appointments.length,
            data: {
                appointments
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !['UPCOMING', 'COMPLETED', 'CANCELLED'].includes(status)) {
            return next(new AppError('Invalid status', 400));
        }

        // Check if appointment exists and belongs to user (or is admin)
        const appointment = await Appointment.findById(id);
        if (!appointment) {
            return next(new AppError('Appointment not found', 404));
        }

        if (req.user.role !== 'ADMIN' && appointment.user_id !== req.user.id) {
            return next(new AppError('You do not have permission to update this appointment', 403));
        }

        await Appointment.updateStatus(id, status);

        res.status(200).json({
            status: 'success',
            message: 'Appointment status updated'
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteAppointment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return next(new AppError('Appointment not found', 404));
        }

        if (req.user.role !== 'ADMIN' && appointment.user_id !== req.user.id) {
            return next(new AppError('You do not have permission to delete this appointment', 403));
        }

        await Appointment.delete(id);

        res.status(204).json({
            status: 'success',
            data: null
        });
    } catch (err) {
        next(err);
    }
};
