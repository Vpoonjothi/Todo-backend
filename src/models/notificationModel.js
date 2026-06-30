const db = require('../config/db');

class Notification {
    static async create({ user_id, user_type = 'EMPLOYEE', title, message, project_id }) {
        const sql = `
            INSERT INTO notifications (user_id, user_type, title, message, project_id)
            VALUES (?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [user_id, user_type, title, message, project_id || null]);
        return result.insertId;
    }

    static async getByUserId(user_id, user_type = 'EMPLOYEE') {
        const sql = `
            SELECT * FROM notifications 
            WHERE user_id = ? AND user_type = ?
            ORDER BY created_at DESC
        `;
        const [rows] = await db.execute(sql, [user_id, user_type]);
        return rows;
    }

    static async markAsRead(id) {
        const sql = `UPDATE notifications SET read_status = TRUE WHERE id = ?`;
        await db.execute(sql, [id]);
    }

    static async markAllAsRead(user_id, user_type = 'EMPLOYEE') {
        const sql = `UPDATE notifications SET read_status = TRUE WHERE user_id = ? AND user_type = ?`;
        await db.execute(sql, [user_id, user_type]);
    }

    static async notifyAllAdmins(title, message, project_id) {
        // Assume users table has admins with role 'ADMIN'
        const sql = `SELECT id FROM users WHERE role = 'ADMIN' AND (is_deleted = FALSE OR is_deleted IS NULL)`;
        const [admins] = await db.execute(sql);
        
        for (const admin of admins) {
            await Notification.create({
                user_id: admin.id,
                user_type: 'USER',
                title,
                message,
                project_id
            });
        }
    }
}

module.exports = Notification;
