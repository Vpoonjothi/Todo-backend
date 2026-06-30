const db = require('../config/db');

class SchoolEnquiry {
    static async create(data) {
        const { school_name, contact_person_name, mobile_number, email, location, approx_students, source } = data;
        const sql = `
            INSERT INTO school_enquiries 
            (school_name, contact_person_name, mobile_number, email, location, approx_students, source) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [
            school_name,
            contact_person_name || null,
            mobile_number,
            email,
            location || null,
            approx_students || null,
            source || 'Website Demo Request'
        ]);
        return result.insertId;
    }

    static async findAll({ page = 1, limit = 20, status, search, startDate, endDate }) {
        const offset = (page - 1) * limit;
        let whereClause = ' WHERE 1=1';
        const params = [];

        if (status) {
            whereClause += ' AND status = ?';
            params.push(status);
        }

        if (search) {
            whereClause += ' AND (school_name LIKE ? OR mobile_number LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        if (startDate) {
            whereClause += ' AND DATE(created_at) >= ?';
            params.push(startDate);
        }

        if (endDate) {
            whereClause += ' AND DATE(created_at) <= ?';
            params.push(endDate);
        }

        const countSql = `SELECT COUNT(*) as total FROM school_enquiries ${whereClause}`;
        const [countRows] = await db.execute(countSql, params);
        const total = countRows[0].total;

        const fetchSql = `
            SELECT e.*, 
                   (SELECT s.id FROM schools s WHERE LOWER(s.name) COLLATE utf8mb4_unicode_ci = LOWER(e.school_name) COLLATE utf8mb4_unicode_ci AND LOWER(s.district) COLLATE utf8mb4_unicode_ci = LOWER(IFNULL(e.location, 'Unassigned')) COLLATE utf8mb4_unicode_ci LIMIT 1) as master_school_id
            FROM school_enquiries e
            ${whereClause} 
            ORDER BY created_at DESC 
            LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
        `;
        const [rows] = await db.execute(fetchSql, params);

        return { enquiries: rows, total };
    }

    static async updateStatus(id, status) {
        const sql = 'UPDATE school_enquiries SET status = ? WHERE id = ?';
        const [result] = await db.execute(sql, [status, id]);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const sql = 'DELETE FROM school_enquiries WHERE id = ?';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }
}

module.exports = SchoolEnquiry;
