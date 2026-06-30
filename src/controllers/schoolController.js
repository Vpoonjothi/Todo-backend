const xlsx = require('xlsx');
const School = require('../models/schoolModel');
const AuditLog = require('../models/auditLogModel');
const AppError = require('../utils/AppError');
const fs = require('fs');

const getContactDetails = (phoneStr) => {
    if (!phoneStr) return { landline: null, mobile: null };
    const parts = phoneStr.split(',').map(p => p.trim()).filter(Boolean);
    let mobiles = [];
    let landlines = [];

    for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const digits = p.replace(/\D/g, '');

        if (digits.length === 10 && /^[6-9]/.test(digits)) {
            mobiles.push(p);
        } else if (digits.length === 12 && digits.startsWith('91')) {
            mobiles.push(p);
        } else if ((p === '91' || p === '+91') && i < parts.length - 1 && parts[i + 1].replace(/\D/g, '').length === 10) {
            mobiles.push(`+91 ${parts[i + 1]}`);
            i++;
        } else if (digits.length >= 6 && digits.length <= 8 && i > 0 && parts[i - 1].replace(/\D/g, '').length <= 5) {
            const lastLandline = landlines.pop();
            landlines.push(`${parts[i - 1]}-${p}`);
        } else {
            landlines.push(p);
        }
    }
    return {
        landline: landlines.length > 0 ? landlines.join(', ') : null,
        mobile: mobiles.length > 0 ? mobiles.join(', ') : null
    };
};

exports.uploadSchools = async (req, res, next) => {
    try {
        if (!req.file) {
            return next(new AppError('Please upload an Excel file', 400));
        }

        const { board } = req.body;
        const normalizedBoard = board ? String(board).toUpperCase().trim() : '';

        if (!normalizedBoard || !['CBSE', 'STATE'].includes(normalizedBoard)) {
            return next(new AppError('Please specify valid board type: CBSE or STATE', 400));
        }

        const workbook = xlsx.read(req.file.buffer || fs.readFileSync(req.file.path), { type: 'buffer' });
        const sheetNames = workbook.SheetNames;

        let allSchools = [];

        sheetNames.forEach(sheetName => {
            const sheet = workbook.Sheets[sheetName];
            const rows = xlsx.utils.sheet_to_json(sheet, { defval: "" });

            rows.forEach((row) => {
                const name = row['School Name'] || row['SCHOOL NAME'] || row['school name'] || row['Name'] || row['NAME'];
                if (!name) return;

                let mergedPhone = '';
                let email = null;

                if (normalizedBoard === 'CBSE') {
                    let phone1 = row['Phone 1'] || row['PHONE 1'] || row['Mobile'] || '';
                    let phone2 = row['Phone 2'] || row['PHONE 2'] || '';
                    mergedPhone = [String(phone1).trim(), String(phone2).trim()].filter(p => p && p !== 'undefined' && p !== '').join(', ');
                    email = row['Email'] || row['EMAIL'] || row['email'] || null;
                } else {
                    let telephone = row['Telephone'] || row['TELEPHONE'] || row['Phone'] || '';
                    let correspondentNo = row['Correspondent No'] || row['Correspondent'] || '';
                    let principalNo = row['Principal No'] || row['Principal'] || '';
                    mergedPhone = [String(telephone).trim(), String(correspondentNo).trim(), String(principalNo).trim()].filter(p => p && p !== 'undefined' && p !== '').join(', ');
                    email = row['Email'] || row['EMAIL'] || row['email'] || null;
                }

                const { landline, mobile } = getContactDetails(mergedPhone);

                allSchools.push({
                    name: String(name).trim(),
                    district: String(sheetName).trim(),
                    board: normalizedBoard,
                    landline: landline,
                    mobile: mobile,
                    email: email ? String(email).trim() : null
                });
            });
        });

        if (allSchools.length === 0) {
            return next(new AppError('No valid schools found in the Excel file. Please check column headers.', 400));
        }

        const insertedCount = await School.bulkCreate(allSchools);

        if (req.file.path && fs.existsSync(req.file.path)) try { fs.unlinkSync(req.file.path); } catch (e) { }

        res.status(200).json({
            status: 'success',
            message: `${insertedCount} schools imported successfully`
        });
    } catch (err) {
        if (req.file && fs.existsSync(req.file.path)) try { fs.unlinkSync(req.file.path); } catch (e) { }
        next(err);
    }
};

exports.createSchool = async (req, res, next) => {
    try {
        const { name, district, board, landline, mobile, email, status } = req.body;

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

        const schoolId = await School.create({
            name,
            district,
            board: normalizedBoard,
            landline,
            mobile,
            email,
            status: normalizedStatus
        });

        res.status(201).json({
            status: 'success',
            message: 'School created successfully',
            data: { id: schoolId }
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return next(new AppError('School already exists (Name+District, Email, or Phone). Duplicate entries are not allowed.', 409));
        }
        next(err);
    }
};

exports.getAllSchools = async (req, res, next) => {
    try {
        const { page, limit, board, status, assigned_user_id, search, district } = req.query;

        const pageNum = Math.max(1, parseInt(page) || 1);
        const limitNum = Math.max(1, parseInt(limit) || 20);

        const normalizedBoard = (board && board !== 'ALL') ? String(board).toUpperCase().trim() : undefined;
        const normalizedStatus = status ? String(status).toUpperCase().trim() : undefined;

        const { schools, total } = await School.findAll({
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
        const districts = await School.getDistricts();
        res.status(200).json({
            status: 'success',
            districts
        });
    } catch (err) {
        next(err);
    }
};

exports.getDeletedSchools = async (req, res, next) => {
    try {
        if (req.user.role !== 'ADMIN') {
            return next(new AppError('Only admins can access deleted schools', 403));
        }

        const deletedSchools = await School.findDeleted();
        const formatted = deletedSchools.map((s) => ({
            id: s.id,
            name: s.name,
            district: s.district,
            board: s.board,
            deletedAt: s.updated_at || s.created_at,
            module: 'SCHOOLS',
            type: 'School',
            deletedBy: s.assigned_user_name || 'Unknown'
        }));

        res.status(200).json({
            success: true,
            status: 'success',
            data: formatted,
            records: formatted
        });
    } catch (err) {
        next(err);
    }
};

exports.assignSchool = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { user_id } = req.body;

        if (!user_id) {
            return next(new AppError('Please provide a user_id', 400));
        }

        const updated = await School.update(id, { assigned_user_id: user_id });

        if (!updated) {
            return next(new AppError('School not found or no change made', 404));
        }

        res.status(200).json({
            status: 'success',
            message: 'School assigned successfully'
        });
    } catch (err) {
        next(err);
    }
};


exports.updateSchool = async (req, res, next) => {
    try {
        // Users are allowed to update schools (Requirement 1)
        // if (req.user.role !== 'ADMIN') {
        //     return next(new AppError('Only admins can update schools', 403));
        // }

        const { id } = req.params;
        const { name, district, board, landline, mobile, email, status } = req.body;

        // Fetch old values for audit logging
        const oldSchool = await School.findById(id);
        if (!oldSchool) {
            return next(new AppError('School not found', 404));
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
            status: normalizedStatus
        };

        const updated = await School.update(id, updateData);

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
            field_name: changes.length > 1 ? 'Multiple Fields' : (changes[0]?.split(':')[0] || 'School Details'),
            old_value: changes.length > 0 ? changes.map(c => c.split('->')[0].trim()).join(', ') : 'Check details',
            new_value: changes.length > 0 ? changes.map(c => c.split('->')[1]?.trim() || 'Updated').join(', ') : `Updated school: ${name}`,
            module: 'SCHOOLS',
            action: 'EDIT',
            entity_id: id,
            description: changes.length > 0 ? `Updated: ${changes.join(' | ')}` : `School ${name} (${id}) updated by ${req.user.role}`
        });

        res.status(200).json({
            status: 'success',
            message: 'School updated successfully'
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return next(new AppError('School already exists (Name+District, Email, or Phone). Duplicate entries are not allowed.', 409));
        }
        next(err);
    }
};

exports.deleteSchool = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (req.user.role !== 'ADMIN') {
            return next(new AppError('Only admins can delete schools', 403));
        }

        const school = await School.findById(id); // To get the name for audit log
        const deleted = await School.softDelete(id);

        if (!deleted) {
            return next(new AppError('School not found', 404));
        }

        // Audit Logging
        await AuditLog.create({
            edited_by_id: req.user.id,
            edited_user_id: null,
            field_name: 'Status',
            old_value: 'Active',
            new_value: 'Soft Deleted',
            module: 'SCHOOLS',
            action: 'SOFT_DELETE',
            entity_id: id,
            description: `Soft deleted school: ${school?.name || id}`
        });

        res.status(200).json({
            status: 'success',
            message: 'School moved to Recently Deleted'
        });
    } catch (err) {
        next(err);
    }
};
