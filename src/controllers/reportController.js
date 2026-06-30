const db = require('../config/db');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

// Helper to generate and send Excel
const sendExcel = (data, fileName, res) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${fileName}.xlsx`);
    res.send(buffer);
};

exports.getSchoolsReport = async (req, res, next) => {
    try {
        const { exportType } = req.query;

        const sql = `
            SELECT 
                s.name as SchoolName, s.district as District, s.board as Board, 
                s.mobile as Mobile, s.email as Email,
                COALESCE(f.outcome_status, 'NOT_FOLLOWED') as Status,
                u.full_name as AssignedTo,
                f.updated_at as LastFollowup
            FROM schools s
            LEFT JOIN followups f ON s.id = f.school_id
            LEFT JOIN users u ON s.assigned_user_id = u.id
            ORDER BY s.created_at DESC
        `;
        const [rows] = await db.query(sql);

        if (exportType === 'excel') {
            return sendExcel(rows, 'Schools_Report', res);
        }

        res.status(200).json({
            status: 'success',
            data: rows
        });
    } catch (err) {
        next(err);
    }
};

exports.getAppointmentsReport = async (req, res, next) => {
    try {
        const { startDate, endDate, userId, status, exportType } = req.query;
        let sql = `
            SELECT 
                s.name as SchoolName, s.district as District,
                u.full_name as StaffName,
                a.visit_date as VisitDate, a.contact_person as ContactPerson,
                a.contact_phone as ContactPhone, a.status as AppointmentStatus,
                a.remarks as Remarks
            FROM appointments a
            JOIN schools s ON a.school_id = s.id
            JOIN users u ON a.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (startDate) {
            sql += ' AND DATE(a.visit_date) >= ?';
            params.push(startDate);
        }
        if (endDate) {
            sql += ' AND DATE(a.visit_date) <= ?';
            params.push(endDate);
        }
        if (userId) {
            sql += ' AND a.user_id = ?';
            params.push(userId);
        }
        if (status) {
            sql += ' AND a.status = ?';
            params.push(status);
        }

        sql += ' ORDER BY a.visit_date DESC';
        const [rows] = await db.execute(sql, params);

        if (exportType === 'excel') {
            return sendExcel(rows, 'Appointments_Report', res);
        }

        res.status(200).json({
            status: 'success',
            data: rows
        });
    } catch (err) {
        next(err);
    }
};

exports.getFollowupsReport = async (req, res, next) => {
    try {
        const { startDate, endDate, userId, status, exportType } = req.query;
        let sql = `
            SELECT 
                s.name as SchoolName, s.district as District,
                u.full_name as StaffName,
                h.status as FollowupStatus, h.remarks as Remarks,
                h.created_at as FollowupDate
            FROM interaction_history h
            JOIN followups f ON h.followup_id = f.id
            JOIN schools s ON f.school_id = s.id
            JOIN users u ON h.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (startDate) {
            sql += ' AND DATE(h.created_at) >= ?';
            params.push(startDate);
        }
        if (endDate) {
            sql += ' AND DATE(h.created_at) <= ?';
            params.push(endDate);
        }
        if (userId) {
            sql += ' AND h.user_id = ?';
            params.push(userId);
        }
        if (status) {
            sql += ' AND h.status = ?';
            params.push(status);
        }

        sql += ' ORDER BY h.created_at DESC';
        const [rows] = await db.execute(sql, params);

        if (exportType === 'excel') {
            return sendExcel(rows, 'Followups_Report', res);
        }

        res.status(200).json({
            status: 'success',
            data: rows
        });
    } catch (err) {
        next(err);
    }
};
