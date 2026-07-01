const db = require('../config/db');

class Conversation {
    static async create({ project_id, user_id, user_role, message }) {
        const sql = `
            INSERT INTO project_conversations (project_id, sender_id, sender_role, message)
            VALUES (?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [project_id, user_id, user_role, message]);
        return result.insertId;
    }

    static async addAttachment(conversation_id, file_url, file_name, file_type) {
        const sql = `
            INSERT INTO conversation_attachments (conversation_id, file_url, file_name, file_type)
            VALUES (?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [conversation_id, file_url, file_name, file_type]);
        return result.insertId;
    }

    static async getByProjectId(project_id) {
        const sql = `
            SELECT pc.*, 
                   COALESCE(e.name, u.full_name) as sender_name
            FROM project_conversations pc
            LEFT JOIN employees e ON pc.sender_id = e.id AND pc.sender_role IN ('DEVELOPER', 'TESTER', 'EMPLOYEE')
            LEFT JOIN users u ON pc.sender_id = u.id AND pc.sender_role = 'ADMIN'
            WHERE pc.project_id = ?
            ORDER BY pc.created_at ASC
        `;
        const [rows] = await db.execute(sql, [project_id]);

        // Fetch attachments for all these conversations
        if (rows.length > 0) {
            const conversationIds = rows.map(r => r.id);
            const placeholders = conversationIds.map(() => '?').join(',');
            const attachSql = `SELECT * FROM conversation_attachments WHERE conversation_id IN (${placeholders})`;
            const [attachRows] = await db.execute(attachSql, conversationIds);

            rows.forEach(r => {
                r.attachments = attachRows.filter(a => a.conversation_id === r.id);
            });
        }

        return rows;
    }
}

module.exports = Conversation;
