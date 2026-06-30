const db = require('../config/db');

class Task {
    static async create({ title, description, school_id, assigned_user_id, employee_id, due_date, status = 'PENDING', priority = 'MEDIUM', created_by }) {
        const sql = `
            INSERT INTO tasks (title, description, school_id, assigned_user_id, employee_id, due_date, status, priority, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [title, description, school_id || null, assigned_user_id || null, employee_id || null, due_date || null, status, priority, created_by || null]);
        return result.insertId;
    }

    static async getAll(filters = {}) {
        let sql = `
            SELECT t.*, s.name as school_name, u.full_name as assigned_user_name, e.name as employee_name, e.position as employee_position
            FROM tasks t
            LEFT JOIN schools s ON t.school_id = s.id
            LEFT JOIN users u ON t.assigned_user_id = u.id
            LEFT JOIN employees e ON t.employee_id = e.id
        `;
        const params = [];

        if (filters.assigned_user_id) {
            sql += ' WHERE t.assigned_user_id = ?';
            params.push(filters.assigned_user_id);
        }

        sql += ' ORDER BY t.due_date ASC, t.created_at DESC';

        const [rows] = await db.execute(sql, params);
        return rows;
    }

    static async findById(id) {
        const sql = `
            SELECT t.*, s.name as school_name, u.full_name as assigned_user_name, e.name as employee_name, e.position as employee_position
            FROM tasks t
            LEFT JOIN schools s ON t.school_id = s.id
            LEFT JOIN users u ON t.assigned_user_id = u.id
            LEFT JOIN employees e ON t.employee_id = e.id
            WHERE t.id = ?
        `;
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        if (data.title) { fields.push('title = ?'); values.push(data.title); }
        if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
        if (data.school_id !== undefined) { fields.push('school_id = ?'); values.push(data.school_id); }
        if (data.assigned_user_id !== undefined) { fields.push('assigned_user_id = ?'); values.push(data.assigned_user_id); }
        if (data.employee_id !== undefined) { fields.push('employee_id = ?'); values.push(data.employee_id); }
        if (data.due_date !== undefined) { fields.push('due_date = ?'); values.push(data.due_date); }
        if (data.status) { fields.push('status = ?'); values.push(data.status); }
        if (data.priority) { fields.push('priority = ?'); values.push(data.priority); }

        if (fields.length === 0) return;

        const sql = `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`;
        values.push(id);

        await db.execute(sql, values);
    }

    static async delete(id) {
        const sql = 'DELETE FROM tasks WHERE id = ?';
        await db.execute(sql, [id]);
    }

    static async getStats(userId = null) {
        let sql = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed
            FROM tasks
        `;
        const params = [];
        if (userId) {
            sql += ' WHERE assigned_user_id = ?';
            params.push(userId);
        }

        const [rows] = await db.execute(sql, params);
        return rows[0];
    }
}

module.exports = Task;
