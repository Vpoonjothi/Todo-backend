const db = require('../config/db');

class Project {
    static async create({ title, description, employee_id, tester_id, due_date, priority }) {
        const sql = `
            INSERT INTO projects 
            (title, description, employee_id, tester_id, due_date, priority, status, last_updated_at) 
            VALUES (?, ?, ?, ?, ?, ?, 'ASSIGNED', CURRENT_TIMESTAMP)
        `;
        const [result] = await db.execute(sql, [
            title, 
            description || null, 
            employee_id, 
            tester_id || null,
            due_date || null, 
            priority || 'Medium'
        ]);
        return result.insertId;
    }

    static async getAll(filters = {}) {
        let sql = `
            SELECT p.*, 
                   e.name as employee_name, e.position as employee_position,
                   t.name as tester_name
            FROM projects p
            LEFT JOIN employees e ON p.employee_id = e.id
            LEFT JOIN employees t ON p.tester_id = t.id
            WHERE (p.is_deleted = FALSE OR p.is_deleted IS NULL)
        `;
        const params = [];

        if (filters.employee_id) {
            sql += ' AND (p.employee_id = ? OR p.tester_id = ?)';
            params.push(filters.employee_id, filters.employee_id);
        }

        if (filters.status) {
            sql += ' AND p.status = ?';
            params.push(filters.status);
        }

        sql += ' ORDER BY p.created_at DESC';

        const [rows] = await db.execute(sql, params);
        return rows;
    }

    static async findById(id) {
        const sql = `
            SELECT p.*, 
                   e.name as employee_name, e.position as employee_position,
                   t.name as tester_name
            FROM projects p
            LEFT JOIN employees e ON p.employee_id = e.id
            LEFT JOIN employees t ON p.tester_id = t.id
            WHERE p.id = ? AND (p.is_deleted = FALSE OR p.is_deleted IS NULL)
        `;
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
        if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
        if (data.employee_id !== undefined) { fields.push('employee_id = ?'); values.push(data.employee_id); }
        if (data.tester_id !== undefined) { fields.push('tester_id = ?'); values.push(data.tester_id); }
        if (data.due_date !== undefined) { fields.push('due_date = ?'); values.push(data.due_date); }
        if (data.priority !== undefined) { fields.push('priority = ?'); values.push(data.priority); }
        if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
        if (data.review_comment !== undefined) { fields.push('review_comment = ?'); values.push(data.review_comment); }
        if (data.review_file !== undefined) { fields.push('review_file = ?'); values.push(data.review_file); }
        if (data.review_file_type !== undefined) { fields.push('review_file_type = ?'); values.push(data.review_file_type); }
        if (data.employee_comment !== undefined) { fields.push('employee_comment = ?'); values.push(data.employee_comment); }
        if (data.employee_file !== undefined) { fields.push('employee_file = ?'); values.push(data.employee_file); }
        if (data.employee_file_type !== undefined) { fields.push('employee_file_type = ?'); values.push(data.employee_file_type); }

        if (fields.length === 0) return;

        fields.push('last_updated_at = CURRENT_TIMESTAMP');

        const sql = `UPDATE projects SET ${fields.join(', ')} WHERE id = ?`;
        values.push(id);

        await db.execute(sql, values);
    }

    static async updateStatus(id, { status, comment, file, file_type, is_employee }) {
        const safeComment = comment || null;
        const safeFile = file || null;
        const safeFileType = file_type || null;

        let sql, params;
        const role = is_employee ? 'employee' : 'admin';
        
        if (is_employee) {
            sql = 'UPDATE projects SET status = ?, employee_comment = ?, employee_file = ?, employee_file_type = ?, review_comment = NULL, review_file = NULL, review_file_type = NULL, last_updated_at = CURRENT_TIMESTAMP WHERE id = ?';
            params = [status, safeComment, safeFile, safeFileType, id];
        } else {
            sql = 'UPDATE projects SET status = ?, review_comment = ?, review_file = ?, review_file_type = ?, employee_comment = NULL, employee_file = NULL, employee_file_type = NULL, last_updated_at = CURRENT_TIMESTAMP WHERE id = ?';
            params = [status, safeComment, safeFile, safeFileType, id];
        }
        
        await db.execute(sql, params);
        
        // Log to history
        if (safeComment || safeFile) {
            await this.logHistory(id, status, safeComment, safeFile, role);
        }
    }

    static async logHistory(projectId, status, comment, fileUrl, role) {
        const safeComment = comment || null;
        const safeFileUrl = fileUrl || null;
        const sql = 'INSERT INTO project_history (project_id, status, comment, file_url, created_role) VALUES (?, ?, ?, ?, ?)';
        await db.execute(sql, [projectId, status, safeComment, safeFileUrl, role]);
    }

    static async getHistory(projectId) {
        const sql = 'SELECT * FROM project_history WHERE project_id = ? ORDER BY created_at DESC';
        const [rows] = await db.execute(sql, [projectId]);
        return rows;
    }

    static async logTimeline(projectId, action, description, createdBy = null, createdRole = null) {
        const sql = 'INSERT INTO project_timeline (project_id, action, description, created_by, created_role) VALUES (?, ?, ?, ?, ?)';
        await db.execute(sql, [projectId, action, description || null, createdBy, createdRole]);
    }

    static async getTimeline(projectId) {
        const sql = `
            SELECT pt.*, 
                   COALESCE(e.name, u.name) as created_by_name
            FROM project_timeline pt
            LEFT JOIN employees e ON pt.created_by = e.id AND pt.created_role IN ('DEVELOPER', 'TESTER', 'EMPLOYEE')
            LEFT JOIN users u ON pt.created_by = u.id AND pt.created_role = 'ADMIN'
            WHERE pt.project_id = ? 
            ORDER BY pt.created_at DESC
        `;
        const [rows] = await db.execute(sql, [projectId]);
        return rows;
    }

    static async delete(id) {
        const sql = 'UPDATE projects SET is_deleted = TRUE WHERE id = ?';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }
}

module.exports = Project;
