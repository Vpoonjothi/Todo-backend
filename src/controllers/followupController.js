const FollowUp = require('../models/followupModel');
const Appointment = require('../models/appointmentModel');
const School = require('../models/schoolModel');
const AppError = require('../utils/AppError');

exports.addFollowUp = async (req, res, next) => {
    try {
        const { id: schoolId } = req.params;
        const { remarks, status, next_followup_date, contact_person, contact_phone, appointment_date } = req.body;

        if (!schoolId) {
            return next(new AppError('School ID is missing', 400));
        }

        if (!remarks || !status) {
            return next(new AppError('Remarks and Status are required', 400));
        }

        if (!req.user || !req.user.id) {
            return next(new AppError('User authentication failed', 401));
        }

        const followUpId = await FollowUp.createForSchool(schoolId, req.user.id, {
            remarks,
            status: status || 'PENDING',
            next_followup_date: next_followup_date || null,
            appointment_date: appointment_date || null,
            contact_person: contact_person || null,
            contact_phone: contact_phone || null
        });



        res.status(201).json({
            status: 'success',
            data: {
                id: followUpId,
                message: 'Follow-up recorded and school status updated.'
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getHistory = async (req, res, next) => {
    try {
        const { id: schoolId } = req.params;

        if (!schoolId) {
            return next(new AppError('School ID is missing', 400));
        }

        const history = await FollowUp.findBySchoolId(schoolId);

        res.status(200).json({
            status: 'success',
            results: history.length,
            data: {
                history
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getFollowUps = async (req, res, next) => {
    try {
        const filters = { ...req.query };

        // RBAC: If not ADMIN, can only see own follow-ups
        if (req.user.role !== 'ADMIN') {
            filters.user_id = req.user.id;
        }

        const followups = await FollowUp.getAll(filters);

        res.status(200).json({
            status: 'success',
            results: followups.length,
            data: {
                followups
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteFollowUp = async (req, res, next) => {
    try {
        const { id: schoolId } = req.params;

        if (!schoolId) {
            return next(new AppError('School ID is missing', 400));
        }

        // Strictly Admin Only
        if (req.user.role !== 'ADMIN') {
            return next(new AppError('Unauthorized: Only Admins can delete follow-up records', 403));
        }

        const deleted = await FollowUp.deleteForSchool(schoolId);

        if (!deleted) {
            return next(new AppError('Follow-up record not found for this school', 404));
        }

        res.status(200).json({
            status: 'success',
            message: 'Follow-up record permanently deleted'
        });
    } catch (err) {
        next(err);
    }
};
