const User = require('../models/userModel');
const AppError = require('../utils/AppError');

exports.getUsers = async (req, res, next) => {
    try {
        const users = await User.getAll();
        res.status(200).json({
            status: 'success',
            data: { users }
        });
    } catch (err) {
        next(err);
    }
};

exports.createUser = async (req, res, next) => {
    try {
        const { full_name, email, phone, password, role, status } = req.body;

        if (!full_name || !email || !password) {
            return next(new AppError('Full name, email and password are required', 400));
        }

        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return next(new AppError('Email already exists', 400));
        }

        const id = await User.create({ full_name, email, phone, password, role, status });
        const user = await User.findById(id);

        res.status(201).json({
            status: 'success',
            data: { user }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const data = req.body;

        await User.update(id, data);
        const user = await User.findById(id);

        res.status(200).json({
            status: 'success',
            data: { user }
        });
    } catch (err) {
        next(err);
    }
};

const AuditLog = require('../models/auditLogModel');

exports.deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);
        const deleted = await User.softDelete(id);

        if (!deleted) {
            return next(new AppError('User not found', 404));
        }

        // Audit Logging
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: id,
            field_name: 'Status',
            old_value: 'Active',
            new_value: 'Soft Deleted',
            module: 'USERS',
            action: 'SOFT_DELETE',
            entity_id: id,
            description: `Soft deleted user: ${user?.full_name || id}`
        });

        res.status(200).json({
            status: 'success',
            message: 'User moved to Recently Deleted'
        });
    } catch (err) {
        next(err);
    }
};
