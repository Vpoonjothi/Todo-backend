const PremiumSchool = require('../models/premiumSchoolModel');
const AuditLog = require('../models/auditLogModel');
const AppError = require('../utils/AppError');

exports.createPremiumSchool = async (req, res, next) => {
    try {
        const { name, district, board, landline, mobile, email, status, campuses, no_of_states, total_cities, no_of_students } = req.body;

        if (!name || !district || !board) {
            return next(new AppError('School name, district, and board are required', 400));
        }

        const normalizedBoard = String(board).toUpperCase().trim();
        if (!['CBSE', 'STATE'].includes(normalizedBoard)) {
            return next(new AppError('Invalid board type', 400));
        }

        let normalizedStatus = (status || 'PENDING').toUpperCase().trim();
        if (normalizedStatus === 'NOT_FOLLOWED') normalizedStatus = 'PENDING';
        if (normalizedStatus === 'COMPLETED') normalizedStatus = 'CLOSED';

        const schoolId = await PremiumSchool.create({
            name,
            district,
            board: normalizedBoard,
            landline,
            mobile,
            email,
            status: normalizedStatus,
            campuses: campuses ? parseInt(campuses) : null,
            no_of_states: no_of_states ? parseInt(no_of_states) : null,
            total_cities: total_cities ? parseInt(total_cities) : null,
            no_of_students: no_of_students ? parseInt(no_of_students) : null
        });

        res.status(201).json({
            status: 'success',
            message: 'Premium School created successfully',
            data: { id: schoolId }
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return next(new AppError('School already exists (Name+District, Email, or Phone). Duplicate entries are not allowed.', 409));
        }
        next(err);
    }
};

exports.getAllPremiumSchools = async (req, res, next) => {
    try {
        const { page, limit, board, status, assigned_user_id, search, district } = req.query;

        const pageNum = Math.max(1, parseInt(page) || 1);
        const limitNum = Math.max(1, parseInt(limit) || 20);

        const normalizedBoard = (board && board !== 'ALL') ? String(board).toUpperCase().trim() : undefined;
        const normalizedStatus = status ? String(status).toUpperCase().trim() : undefined;

        const { schools, total } = await PremiumSchool.findAll({
            page: pageNum,
            limit: limitNum,
            board: normalizedBoard,
            status: normalizedStatus,
            assigned_user_id: assigned_user_id || undefined,
            search: search || undefined,
            district: district || undefined
        });

        res.status(200).json({
            status: 'success',
            results: schools.length,
            schools: schools,
            pagination: {
                total: total,
                page: pageNum,
                pages: Math.ceil(total / limitNum)
            }
        });
    } catch (err) {
        next(err);
    }
};

exports.getDistricts = async (req, res, next) => {
    try {
        const districts = await PremiumSchool.getDistricts();
        res.status(200).json({
            status: 'success',
            districts
        });
    } catch (err) {
        next(err);
    }
};

exports.getPremiumSchoolById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const school = await PremiumSchool.findById(id);

        if (!school) {
            return next(new AppError('Premium School not found', 404));
        }

        res.status(200).json({
            status: 'success',
            data: { school }
        });
    } catch (err) {
        next(err);
    }
};

exports.updatePremiumSchool = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, district, board, landline, mobile, email, status, campuses, no_of_states, total_cities, no_of_students } = req.body;

        // Fetch old values for audit logging
        const oldSchool = await PremiumSchool.findById(id);
        if (!oldSchool) {
            return next(new AppError('Premium School not found', 404));
        }

        let normalizedStatus = status ? String(status).toUpperCase().trim() : undefined;
        if (normalizedStatus === 'NOT_FOLLOWED') normalizedStatus = 'PENDING';
        if (normalizedStatus === 'COMPLETED') normalizedStatus = 'CLOSED';

        const updateData = {
            name,
            district,
            board: board ? String(board).toUpperCase().trim() : undefined,
            landline,
            mobile,
            email,
            status: normalizedStatus,
            campuses: campuses !== undefined ? (campuses ? parseInt(campuses) : null) : undefined,
            no_of_states: no_of_states !== undefined ? (no_of_states ? parseInt(no_of_states) : null) : undefined,
            total_cities: total_cities !== undefined ? (total_cities ? parseInt(total_cities) : null) : undefined,
            no_of_students: no_of_students !== undefined ? (no_of_students ? parseInt(no_of_students) : null) : undefined
        };

        const updated = await PremiumSchool.update(id, updateData);

        if (!updated) {
            return next(new AppError('No changes made', 400));
        }

        // Construct change details
        const changes = [];
        if (name && name !== oldSchool.name) changes.push(`Name: ${oldSchool.name} -> ${name}`);
        if (district && district !== oldSchool.district) changes.push(`District: ${oldSchool.district} -> ${district}`);
        if (normalizedStatus && normalizedStatus !== oldSchool.status) changes.push(`Status: ${oldSchool.status} -> ${normalizedStatus}`);
        if (board && String(board).toUpperCase().trim() !== oldSchool.board) changes.push(`Board: ${oldSchool.board} -> ${board}`);

        // Audit Logging
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: null,
            field_name: changes.length > 1 ? 'Multiple Fields' : (changes[0]?.split(':')[0] || 'Premium School Details'),
            old_value: changes.length > 0 ? changes.map(c => c.split('->')[0].trim()).join(', ') : 'Check details',
            new_value: changes.length > 0 ? changes.map(c => c.split('->')[1]?.trim() || 'Updated').join(', ') : `Updated premium school: ${name}`,
            module: 'PREMIUM_SCHOOLS',
            action: 'EDIT',
            entity_id: id,
            description: changes.length > 0 ? `Updated: ${changes.join(' | ')}` : `Premium School ${name} (${id}) updated by ${req.user.role}`
        });

        res.status(200).json({
            status: 'success',
            message: 'Premium School updated successfully'
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return next(new AppError('School already exists (Name+District, Email, or Phone). Duplicate entries are not allowed.', 409));
        }
        next(err);
    }
};

exports.deletePremiumSchool = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (req.user.role !== 'ADMIN') {
            return next(new AppError('Only admins can delete premium schools', 403));
        }

        const school = await PremiumSchool.findById(id); // To get the name for audit log
        const deleted = await PremiumSchool.softDelete(id);

        if (!deleted) {
            return next(new AppError('Premium School not found', 404));
        }

        // Audit Logging
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: null,
            field_name: 'Status',
            old_value: 'Active',
            new_value: 'Soft Deleted',
            module: 'PREMIUM_SCHOOLS',
            action: 'SOFT_DELETE',
            entity_id: id,
            description: `Soft deleted premium school: ${school?.name || id}`
        });

        res.status(200).json({
            status: 'success',
            message: 'Premium School moved to Recently Deleted'
        });
    } catch (err) {
        next(err);
    }
};
