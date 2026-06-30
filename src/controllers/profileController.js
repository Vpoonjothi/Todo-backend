const User = require('../models/userModel');
const AppError = require('../utils/AppError');
const db = require('../config/db');
const AuditLog = require('../models/auditLogModel');
const bcrypt = require('bcryptjs');

exports.updateMe = async (req, res, next) => {
    try {
        const { full_name } = req.body;
        const updateData = {};

        if (full_name) updateData.full_name = full_name;
        if (req.file) {
            updateData.profile_picture = `/uploads/${req.file.filename}`;
        }

        if (Object.keys(updateData).length === 0) {
            return next(new AppError('No data provided to update', 400));
        }

        const [oldUserRows] = await db.execute('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
        const oldFullName = oldUserRows[0].full_name;

        await User.update(req.user.id, updateData);

        if (full_name && full_name !== oldFullName) {
            await AuditLog.create({
                edited_by_id: req.user.id,
                edited_user_id: req.user.id,
                field_name: 'Full Name',
                old_value: oldFullName,
                new_value: full_name,
                module: 'PROFILE',
                action: 'UPDATE',
                entity_id: req.user.id,
                description: `User ${req.user.email} updated their full name`
            });
        }

        if (req.file) {
            await AuditLog.create({
                edited_by_id: req.user.id,
                edited_user_id: req.user.id,
                field_name: 'Profile Picture',
                old_value: 'Previous Picture',
                new_value: 'New Picture',
                module: 'PROFILE',
                action: 'UPDATE',
                entity_id: req.user.id,
                description: `User ${req.user.email} updated their profile picture`
            });
        }

        const [userRows] = await db.execute('SELECT id, full_name, email, profile_picture, role FROM users WHERE id = ?', [req.user.id]);

        res.status(200).json({
            status: 'success',
            data: {
                user: userRows[0]
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return next(new AppError('Please provide current, new, and confirm password', 400));
        }

        if (newPassword !== confirmPassword) {
            return next(new AppError('Passwords do not match', 400));
        }

        // 1. Get user from DB with password hash
        const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
        const user = rows[0];

        // 2. Check if current password is correct
        const isCorrect = await User.comparePassword(currentPassword, user.password_hash);
        if (!isCorrect) {
            return next(new AppError('Current password is incorrect', 401));
        }

        // 3. Update password
        await User.update(req.user.id, { password: newPassword });

        // 4. Audit Log
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: req.user.id,
            field_name: 'Password',
            old_value: '********',
            new_value: '********',
            module: 'PROFILE',
            action: 'CHANGE_PASSWORD',
            entity_id: req.user.id,
            description: `User ${req.user.email} changed their password`
        });

        res.status(200).json({
            status: 'success',
            message: 'Password updated successfully'
        });
    } catch (err) {
        next(err);
    }
};
