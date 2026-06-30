const db = require('../config/db');

class FollowUp {
    static async createForSchool(schoolId, userId, data) {
        const { remarks, status, next_followup_date, contact_person, contact_phone, appointment_date } = data;

        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // 1. Check if follow-up already exists for this school (Single Source of Truth)
            const [existing] = await connection.execute(
                'SELECT id FROM followups WHERE school_id = ? FOR UPDATE',
                [schoolId]
            );

            let followupId;
            if (existing && existing.length > 0) {
                // UPDATE existing persistent follow-up
                followupId = existing[0].id;
                const sqlUpdateF = `
                    UPDATE followups 
                    SET user_id = ?, remarks = ?, outcome_status = ?, 
                        next_followup_date = ?, contact_person = ?, contact_phone = ?, updated_at = NOW()
                    WHERE id = ?
                `;
                await connection.execute(sqlUpdateF, [
                    userId, remarks || '', status || 'PENDING',
                    next_followup_date || null, contact_person || null, contact_phone || null,
                    followupId
                ]);
            } else {
                // INSERT new persistent follow-up
                const sqlInsert = `
                    INSERT INTO followups (school_id, user_id, remarks, outcome_status, next_followup_date, contact_person, contact_phone)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `;
                const [fResult] = await connection.execute(sqlInsert, [
                    schoolId, userId, remarks || '', status || 'PENDING',
                    next_followup_date || null, contact_person || null, contact_phone || null
                ]);
                followupId = fResult.insertId;
            }

            // 2. Log to Interaction History
            const sqlHistory = `
                INSERT INTO interaction_history (followup_id, user_id, remarks, status)
                VALUES (?, ?, ?, ?)
            `;
            await connection.execute(sqlHistory, [
                followupId, userId, remarks || '', status || 'PENDING'
            ]);

            // 3. Update School Status (Mirror Follow-up Status)
            const sqlUpdateSchool = `
                UPDATE schools 
                SET status = ?, next_followup_date = ?, assigned_user_id = ?
                WHERE id = ?
            `;
            await connection.execute(sqlUpdateSchool, [
                status || 'PENDING',
                next_followup_date || null,
                userId,
                schoolId
            ]);

            // 4. Auto-create Appointment if appointment_date is provided
            if (appointment_date) {
                const sqlAppointment = `
                    INSERT INTO appointments 
                    (school_id, user_id, followup_id, visit_date, contact_person, contact_phone, remarks, status) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'UPCOMING')
                `;
                const appointmentRemarks = remarks
                    ? `Status: ${status} - ${remarks}`
                    : `Status: ${status} - Scheduled via Follow-up`;

                await connection.execute(sqlAppointment, [
                    schoolId, userId, followupId, appointment_date,
                    contact_person || 'N/A', contact_phone || 'N/A', appointmentRemarks
                ]);
            }

            await connection.commit();
            return followupId;
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    }

    static async findBySchoolId(schoolId) {
        // Return interaction history for a specific school
        const sql = `
            SELECT h.*, u.full_name as user_name
            FROM interaction_history h
            JOIN followups f ON h.followup_id = f.id
            JOIN users u ON h.user_id = u.id
            WHERE f.school_id = ?
            ORDER BY h.created_at DESC
        `;
        const [rows] = await db.execute(sql, [schoolId]);
        return rows;
    }

    static async getAll(filters = {}) {
        // Return all persistent follow-ups with strictly one per school (enforced by schema/logic, but DISTINCT helps)
        // We GROUP BY f.id to ensure uniqueness if joins cause multiplication (unlikely here but safe)
        let sql = `
            SELECT f.*, s.name as school_name, s.district, s.board, u.full_name as user_name
            FROM followups f
            JOIN schools s ON f.school_id = s.id
            JOIN users u ON f.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (filters.user_id && filters.user_id !== 'undefined') {
            sql += ' AND f.user_id = ?';
            params.push(filters.user_id);
        }

        if (filters.school_id && filters.school_id !== 'undefined') {
            sql += ' AND f.school_id = ?';
            params.push(filters.school_id);
        }

        if (filters.status && filters.status !== '') {
            sql += ' AND f.outcome_status = ?';
            params.push(filters.status);
        }

        if (filters.district && filters.district !== '') {
            sql += ' AND s.district = ?';
            params.push(filters.district);
        }

        if (filters.search && filters.search.trim() !== '') {
            sql += ' AND (s.name LIKE ? OR f.remarks LIKE ?)';
            params.push(`%${filters.search.trim()}%`, `%${filters.search.trim()}%`);
        }

        if (filters.date && filters.date !== '') {
            sql += ' AND DATE(f.updated_at) = ?';
            params.push(filters.date);
        }

        sql += ' GROUP BY f.id ORDER BY f.updated_at DESC';

        const [rows] = await db.execute(sql, params);
        return rows;
    }
    static async deleteForSchool(schoolId) {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // 1. Delete follow-up record
            const sqlDeleteF = 'DELETE FROM followups WHERE school_id = ?';
            const [result] = await connection.execute(sqlDeleteF, [schoolId]);

            // 2. Reset School Status to allow new assignment/follow-up
            if (result.affectedRows > 0) {
                const sqlResetSchool = `
                    UPDATE schools 
                    SET status = 'NOT_FOLLOWED', next_followup_date = NULL 
                    WHERE id = ?
                `;
                await connection.execute(sqlResetSchool, [schoolId]);
            }

            // Note: We typically keep interaction_history even if the active follow-up card is deleted,
            // but the request implies "permanently deleted". If history should be wiped too:
            // await connection.execute('DELETE FROM interaction_history WHERE followup_id ...'); 
            // However, usually history is valuable. The request says "follow-up record must be permanently deleted".
            // The "followup card" usually corresponds to the entry in 'followups' table.

            await connection.commit();
            return result.affectedRows > 0;
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    }
}

module.exports = FollowUp;
