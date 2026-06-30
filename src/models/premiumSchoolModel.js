const db = require('../config/db');

class PremiumSchool {
    static async create(schoolData) {
        const { name, district, board, landline, mobile, email, assigned_user_id, status, campuses, no_of_states, total_cities, no_of_students } = schoolData;
        const sql = `
      INSERT INTO schools (name, district, board, landline, mobile, email, assigned_user_id, status, is_premium, campuses, no_of_states, total_cities, no_of_students)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?, ?)
    `;
        const [result] = await db.execute(sql, [
            name,
            district,
            board,
            landline || null,
            mobile || null,
            email || null,
            assigned_user_id || null,
            status || 'PENDING',
            campuses || null,
            no_of_states || null,
            total_cities || null,
            no_of_students || null
        ]);
        return result.insertId;
    }

    static async findAll({ page = 1, limit = 20, board, status, assigned_user_id, search, district }) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.max(1, parseInt(limit, 10) || 20);
        const offset = (pageNum - 1) * limitNum;

        let whereClause = ' WHERE s.is_premium = TRUE AND (s.is_deleted = FALSE OR s.is_deleted IS NULL)';
        const params = [];

        if (board && board !== '' && board !== 'ALL') {
            whereClause += ' AND s.board = ?';
            params.push(board);
        }

        if (status && status !== '') {
            if (status === 'NOT_FOLLOWED') {
                whereClause += ' AND f.outcome_status IS NULL';
            } else {
                whereClause += ' AND f.outcome_status = ?';
                params.push(status);
            }
        }

        if (district && district !== '' && district !== 'ALL') {
            whereClause += ' AND s.district = ?';
            params.push(district);
        }
        if (assigned_user_id && assigned_user_id !== 'undefined') {
            whereClause += ' AND s.assigned_user_id = ?';
            params.push(assigned_user_id);
        }
        if (search && search.trim() !== '') {
            whereClause += ' AND (s.name LIKE ? OR s.district LIKE ? OR s.mobile LIKE ? OR s.landline LIKE ?)';
            params.push(`%${search.trim()}%`, `%${search.trim()}%`, `%${search.trim()}%`, `%${search.trim()}%`);
        }

        const joinClause = `
            LEFT JOIN users u ON s.assigned_user_id = u.id
            LEFT JOIN (
                SELECT f1.school_id, f1.outcome_status
                FROM followups f1
                INNER JOIN (
                    SELECT school_id, MAX(id) AS max_id
                    FROM followups
                    GROUP BY school_id
                ) f2 ON f1.id = f2.max_id
            ) f ON s.id = f.school_id
        `;

        const countSql = `SELECT COUNT(DISTINCT s.id) as total FROM schools s ${joinClause} ${whereClause}`;
        const [countRows] = await db.execute(countSql, params);
        const total = countRows[0].total;

        const fetchSql = `
            SELECT 
                s.id, s.name, s.district, s.board, s.landline, s.mobile, s.email, 
                s.assigned_user_id, s.created_at, s.updated_at,
                s.campuses, s.no_of_states, s.total_cities, s.no_of_students,
                COALESCE(f.outcome_status, 'NOT_FOLLOWED') as status,
                u.full_name as assigned_user_name 
            FROM schools s
            ${joinClause}
            ${whereClause}
            ORDER BY s.created_at DESC 
            LIMIT ${limitNum} OFFSET ${offset}
        `;

        const [rows] = await db.query(fetchSql, params);

        return {
            schools: rows,
            total
        };
    }

    static async getDistricts() {
        const sql = 'SELECT DISTINCT district FROM schools WHERE is_premium = TRUE AND (is_deleted = FALSE OR is_deleted IS NULL) AND district IS NOT NULL AND district != "" ORDER BY district ASC';
        const [rows] = await db.execute(sql);
        return rows.map(row => row.district);
    }

    static async findById(id) {
        const sql = `
            SELECT 
                s.*, 
                COALESCE(f.outcome_status, 'NOT_FOLLOWED') as status,
                u.full_name as assigned_user_name
            FROM schools s
            LEFT JOIN users u ON s.assigned_user_id = u.id
            LEFT JOIN followups f ON s.id = f.school_id
            WHERE s.id = ? AND s.is_premium = TRUE AND (s.is_deleted = FALSE OR s.is_deleted IS NULL)
        `;
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async update(id, data) {
        const keys = Object.keys(data).filter(key => data[key] !== undefined);
        if (keys.length === 0) return false;

        const setClause = keys.map(key => `${key} = ?`).join(', ');
        const values = [...keys.map(key => data[key]), id];

        const sql = `UPDATE schools SET ${setClause} WHERE id = ? AND is_premium = TRUE`;
        const [result] = await db.execute(sql, values);
        return result.affectedRows > 0;
    }

    static async softDelete(id) {
        const sql = 'UPDATE schools SET is_deleted = TRUE WHERE id = ? AND is_premium = TRUE';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }

    static async restore(id) {
        const sql = 'UPDATE schools SET is_deleted = FALSE WHERE id = ? AND is_premium = TRUE';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }

    static async permanentDelete(id) {
        const sql = 'DELETE FROM schools WHERE id = ? AND is_premium = TRUE';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }

    static async findDeleted() {
        const sql = `
            SELECT s.*, u.full_name as assigned_user_name 
            FROM schools s
            LEFT JOIN users u ON s.assigned_user_id = u.id
            WHERE s.is_deleted = TRUE AND s.is_premium = TRUE
            ORDER BY s.updated_at DESC
        `;
        const [rows] = await db.execute(sql);
        return rows;
    }
}

module.exports = PremiumSchool;
