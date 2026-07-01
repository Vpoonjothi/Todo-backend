const db = require('../config/db');

class Bug {
    static async create(data) {
        const { project_id, module, screen, title, description, expected_result, actual_result, steps_to_reproduce, priority, severity, assigned_to, reporter_id } = data;
        const sql = `
            INSERT INTO bugs (project_id, module, screen, title, description, expected_result, actual_result, steps_to_reproduce, priority, severity, assigned_to, reporter_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [project_id, module || null, screen || null, title, description || null, expected_result || null, actual_result || null, steps_to_reproduce || null, priority || 'MEDIUM', severity || 'MINOR', assigned_to || null, reporter_id]);
        return result.insertId;
    }

    static async getAllByProject(projectId) {
        const sql = `
            SELECT b.*, 
                   COALESCE(a.name, pa.name) AS assigned_to_name,
                   r.name AS reporter_name
            FROM bugs b
            LEFT JOIN projects p ON b.project_id = p.id
            LEFT JOIN employees pa ON p.employee_id = pa.id
            LEFT JOIN employees a ON b.assigned_to = a.id
            LEFT JOIN employees r ON b.reporter_id = r.id
            WHERE b.project_id = ? AND b.is_deleted = FALSE
            ORDER BY b.created_at DESC
        `;
        const [rows] = await db.execute(sql, [projectId]);
        return rows;
    }

    static async getById(id) {
        const sql = `
            SELECT b.*, 
                   COALESCE(a.name, pa.name) AS assigned_to_name,
                   r.name AS reporter_name
            FROM bugs b
            LEFT JOIN projects p ON b.project_id = p.id
            LEFT JOIN employees pa ON p.employee_id = pa.id
            LEFT JOIN employees a ON b.assigned_to = a.id
            LEFT JOIN employees r ON b.reporter_id = r.id
            WHERE b.id = ? AND b.is_deleted = FALSE
        `;
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async update(id, data) {
        const fields = [];
        const values = [];
        
        for (const [key, value] of Object.entries(data)) {
            if (value !== undefined) {
                fields.push(`${key} = ?`);
                values.push(value);
            }
        }

        if (fields.length === 0) return;

        const sql = `UPDATE bugs SET ${fields.join(', ')} WHERE id = ?`;
        values.push(id);
        
        await db.execute(sql, values);
    }

    static async delete(id) {
        const sql = 'UPDATE bugs SET is_deleted = TRUE WHERE id = ?';
        await db.execute(sql, [id]);
    }

    static async addComment(bugId, comment, userId, userRole, oldStatus = null, newStatus = null) {
        const sql = `
            INSERT INTO bug_comments (bug_id, comment, user_id, user_role, old_status, new_status)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [bugId, comment, userId, userRole, oldStatus, newStatus]);
        return result.insertId;
    }

    static async getComments(bugId) {
        const sql = `
            SELECT c.*, 
                   COALESCE(e.name, u.full_name) as user_name
            FROM bug_comments c
            LEFT JOIN employees e ON c.user_id = e.id AND c.user_role IN ('DEVELOPER', 'TESTER', 'EMPLOYEE')
            LEFT JOIN users u ON c.user_id = u.id AND c.user_role = 'ADMIN'
            WHERE c.bug_id = ?
            ORDER BY c.created_at ASC
        `;
        const [rows] = await db.execute(sql, [bugId]);
        return rows;
    }

    static async addAttachment(bugId, commentId, fileUrl, fileName, fileType, uploaderId, uploaderRole) {
        const sql = `
            INSERT INTO bug_attachments (bug_id, comment_id, file_url, file_name, file_type, uploader_id, uploader_role)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [bugId, commentId, fileUrl, fileName, fileType, uploaderId, uploaderRole]);
        return result.insertId;
    }

    static async getAttachments(bugId) {
        const sql = `
            SELECT a.*, 
                   COALESCE(e.name, u.full_name) as uploader_name
            FROM bug_attachments a
            LEFT JOIN employees e ON a.uploader_id = e.id AND a.uploader_role IN ('DEVELOPER', 'TESTER', 'EMPLOYEE')
            LEFT JOIN users u ON a.uploader_id = u.id AND a.uploader_role = 'ADMIN'
            WHERE a.bug_id = ?
            ORDER BY a.created_at ASC
        `;
        const [rows] = await db.execute(sql, [bugId]);
        return rows;
    }

    static async getStatsForProject(projectId) {
        const sql = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) as open,
                SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN status = 'FIXED' THEN 1 ELSE 0 END) as fixed,
                SUM(CASE WHEN status = 'VERIFIED' THEN 1 ELSE 0 END) as verified,
                SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) as closed,
                SUM(CASE WHEN severity = 'CRITICAL' AND status NOT IN ('CLOSED', 'VERIFIED') THEN 1 ELSE 0 END) as critical_active
            FROM bugs 
            WHERE project_id = ? AND is_deleted = FALSE
        `;
        const [rows] = await db.execute(sql, [projectId]);
        return rows[0];
    }
}

module.exports = Bug;
