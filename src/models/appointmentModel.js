const db = require('../config/db');

class Appointment {
    static async create({ school_id, user_id, followup_id, visit_date, contact_person, contact_phone, remarks }) {
        const sql = `
            INSERT INTO appointments 
            (school_id, user_id, followup_id, visit_date, contact_person, contact_phone, remarks, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, 'UPCOMING')
        `;
        const [result] = await db.execute(sql, [school_id, user_id, followup_id, visit_date, contact_person, contact_phone, remarks]);
        return result.insertId;
    }

    static async getAll(filters) {
        let sql = `
            SELECT a.*, 
                   s.name as school_name, s.district,
                   u.full_name as user_name
            FROM appointments a
            JOIN schools s ON a.school_id = s.id
            JOIN users u ON a.user_id = u.id
            WHERE 1=1
        `;
        const values = [];

        if (filters.startDate) {
            sql += ' AND DATE(a.visit_date) >= ?';
            values.push(filters.startDate);
        }
        if (filters.endDate) {
            sql += ' AND DATE(a.visit_date) <= ?';
            values.push(filters.endDate);
        }
        if (filters.status) {
            sql += ' AND a.status = ?';
            values.push(filters.status);
        }

        // RBAC: If a specific userId is passed (either for filtering by admin or forcing own ID for user)
        if (filters.userId) {
            sql += ' AND a.user_id = ?';
            values.push(filters.userId);
        }

        sql += ' ORDER BY a.visit_date ASC';

        const [rows] = await db.execute(sql, values);
        return rows;
    }

    static async updateStatus(id, status) {
        const sql = 'UPDATE appointments SET status = ? WHERE id = ?';
        await db.execute(sql, [status, id]);
    }

    static async findById(id) {
        const sql = `
            SELECT a.*, 
                   s.name as school_name, s.district,
                   u.full_name as user_name
            FROM appointments a
            JOIN schools s ON a.school_id = s.id
            JOIN users u ON a.user_id = u.id
            WHERE a.id = ?
        `;
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async delete(id) {
        const sql = 'DELETE FROM appointments WHERE id = ?';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }
}

module.exports = Appointment;
