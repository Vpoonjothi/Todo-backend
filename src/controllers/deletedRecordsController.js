const School = require('../models/schoolModel');
const PremiumSchool = require('../models/premiumSchoolModel');
const User = require('../models/userModel');
const AuditLog = require('../models/auditLogModel');
const AppError = require('../utils/AppError');
const db = require('../config/db');

exports.getRecentlyDeleted = async (req, res, next) => {
    try {
        if (req.user.role !== 'ADMIN') {
            return next(new AppError('Only admins can access recently deleted records', 403));
        }

        const deletedSchools = await School.findDeleted();
        const deletedPremiumSchools = await PremiumSchool.findDeleted();
        const deletedUsers = await User.findDeleted();

        // Combine and format
        let allDeleted = [
            ...deletedSchools.map(s => ({
                id: s.id,
                name: s.name,
                deletedAt: s.updated_at || s.created_at,
                module: 'SCHOOLS',
                type: 'School'
            })),
            ...deletedPremiumSchools.map(s => ({
                id: s.id,
                name: s.name,
                deletedAt: s.updated_at || s.created_at,
                module: 'PREMIUM_SCHOOLS',
                type: 'Premium School'
            })),
            ...deletedUsers.map(u => ({
                id: u.id,
                name: u.full_name,
                deletedAt: u.updated_at || u.created_at,
                module: 'USERS',
                type: 'User'
            }))
        ];

        // Enrich with "Deleted By" from audit logs
        const enriched = await Promise.all(allDeleted.map(async (record) => {
            try {
                const [log] = await db.execute(
                    `SELECT u.full_name as deleted_by 
                     FROM audit_logs a 
                     JOIN users u ON a.edited_by_id = u.id 
                     WHERE a.entity_id = ? AND a.module = ? AND a.action = 'SOFT_DELETE' 
                     ORDER BY a.edited_at DESC LIMIT 1`,
                    [String(record.id), record.module]
                );
                return {
                    ...record,
                    deletedBy: log[0]?.deleted_by || 'Unknown'
                };
            } catch (err) {
                console.error(`Error enriching record ${record.id} (${record.module}):`, err);
                return { ...record, deletedBy: 'Unknown' };
            }
        }));

        // Sort by deletedAt DESC
        enriched.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));

        res.status(200).json({
            success: true,
            status: 'success',
            data: enriched,
            records: enriched
        });
    } catch (err) {
        console.error('getRecentlyDeleted Error:', err);
        next(err);
    }
};

exports.restoreRecord = async (req, res, next) => {
    try {
        const { id, module } = req.body;

        if (!id || !module) {
            return next(new AppError('ID and Module are required to restore a record', 400));
        }

        let restored = false;
        let recordName = id;

        if (module === 'SCHOOLS') {
            const school = await School.findById(id);
            if (school) recordName = school.name;
            restored = await School.restore(id);
        }
        else if (module === 'PREMIUM_SCHOOLS') {
            const school = await PremiumSchool.findById(id);
            if (school) recordName = school.name;
            restored = await PremiumSchool.restore(id);
        }
        else if (module === 'USERS') {
            const user = await User.findById(id);
            if (user) recordName = user.full_name;
            restored = await User.restore(id);
        }

        if (!restored) {
            return next(new AppError('Record not found or already restored', 404));
        }

        // Log restoration
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: module === 'USERS' ? id : null,
            field_name: 'is_deleted',
            old_value: 'true',
            new_value: 'false',
            module: module,
            action: 'RESTORE',
            entity_id: id,
            description: `Restored ${module} record: ${recordName}`
        });

        res.status(200).json({
            status: 'success',
            message: 'Record restored successfully'
        });
    } catch (err) {
        next(err);
    }
};

exports.permanentDeleteRecord = async (req, res, next) => {
    try {
        const { id, module } = req.body;

        if (!id || !module) {
            return next(new AppError('ID and Module are required for permanent deletion', 400));
        }

        let deleted = false;
        if (module === 'SCHOOLS') deleted = await School.permanentDelete(id);
        else if (module === 'PREMIUM_SCHOOLS') deleted = await PremiumSchool.permanentDelete(id);
        else if (module === 'USERS') deleted = await User.permanentDelete(id);

        if (!deleted) {
            return next(new AppError('Record not found', 404));
        }

        // Log permanent deletion
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: module === 'USERS' ? id : null,
            field_name: 'Record',
            old_value: 'Soft Deleted',
            new_value: 'Permanently Deleted',
            module: module,
            action: 'PERMANENT_DELETE',
            entity_id: id,
            description: `Permanently deleted ${module} record with ID ${id}`
        });

        res.status(200).json({
            status: 'success',
            message: 'Record permanently deleted'
        });
    } catch (err) {
        next(err);
    }
};
