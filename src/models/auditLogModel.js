const db = require('../config/db');

class AuditLog {
    static async create({ edited_by_id, edited_user_id, field_name, old_value, new_value, module, action, entity_id, description }) {
        const sql = `
            INSERT INTO audit_logs 
            (\`edited_by_id\`, \`edited_user_id\`, \`field_name\`, \`old_value\`, \`new_value\`, \`module\`, \`action\`, \`entity_id\`, \`description\`, \`edited_at\`) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `;

        const [result] = await db.execute(sql, [
            edited_by_id,
            edited_user_id || null,
            field_name || null,
            old_value || null,
            new_value || null,
            module || null,
            action || null,
            entity_id || null,
            description || null
        ]);

        return result.insertId;
    }

    static async getAll() {
        const sql = `
            SELECT 
                al.id,
                al.field_name,
                al.old_value,
                al.new_value,
                al.edited_at,
                u_edited.full_name as edited_user_name,
                u_edited.email as edited_user_email,
                u_by.full_name as edited_by_name,
                u_by.email as edited_by_email
            FROM audit_logs al
            LEFT JOIN users u_edited ON al.edited_user_id = u_edited.id
            LEFT JOIN users u_by ON al.edited_by_id = u_by.id
            ORDER BY al.edited_at DESC
        `;

        const [rows] = await db.execute(sql);
        return rows;
    }

    static async getByUserId(userId) {
        const sql = `
            SELECT 
                al.id,
                al.field_name,
                al.old_value,
                al.new_value,
                al.edited_at,
                u_edited.full_name as edited_user_name,
                u_edited.email as edited_user_email,
                u_by.full_name as edited_by_name,
                u_by.email as edited_by_email
            FROM audit_logs al
            LEFT JOIN users u_edited ON al.edited_user_id = u_edited.id
            LEFT JOIN users u_by ON al.edited_by_id = u_by.id
            WHERE al.edited_user_id = ?
            ORDER BY al.edited_at DESC
        `;

        const [rows] = await db.execute(sql, [userId]);
        return rows;
    }

    static async getByDateRange(startDate, endDate) {
        const sql = `
            SELECT 
                al.id,
                al.field_name,
                al.old_value,
                al.new_value,
                al.edited_at,
                u_edited.full_name as edited_user_name,
                u_edited.email as edited_user_email,
                u_by.full_name as edited_by_name,
                u_by.email as edited_by_email
            FROM audit_logs al
            LEFT JOIN users u_edited ON al.edited_user_id = u_edited.id
            LEFT JOIN users u_by ON al.edited_by_id = u_by.id
            WHERE al.edited_at BETWEEN ? AND ?
            ORDER BY al.edited_at DESC
        `;

        const [rows] = await db.execute(sql, [startDate, endDate]);
        return rows;
    }
}

module.exports = AuditLog;
