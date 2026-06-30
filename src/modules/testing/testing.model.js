const db = require('../../config/db');
const { v4: uuidv4 } = require('uuid');

class TestSession {
    static async create({ title, createdBy }) {
        const id = uuidv4();
        const sql = 'INSERT INTO test_sessions (id, title, createdBy) VALUES (?, ?, ?)';
        await db.execute(sql, [id, title, createdBy]);
        return id;
    }

    static async getAll() {
        const sql = 'SELECT * FROM test_sessions ORDER BY createdAt DESC';
        const [rows] = await db.execute(sql);
        return rows;
    }
}

class TestIssue {
    static async create({ sessionId, module, title, description, fileUrl, priority, status, createdBy, assignedTo }) {
        const id = uuidv4();
        const sql = `
            INSERT INTO test_issues 
            (id, sessionId, module, title, description, fileUrl, priority, status, createdBy, assignedTo) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const values = [
            id, sessionId, module, title, description || null, 
            fileUrl || null, priority || 'Medium', status || 'Open', 
            createdBy || null, assignedTo || null
        ];
        await db.execute(sql, values);
        return id;
    }

    static async getBySession(sessionId) {
        const sql = 'SELECT * FROM test_issues WHERE sessionId = ? ORDER BY createdAt DESC';
        const [rows] = await db.execute(sql, [sessionId]);
        return rows;
    }

    static async updateStatus(id, status) {
        const sql = 'UPDATE test_issues SET status = ? WHERE id = ?';
        await db.execute(sql, [status, id]);
        return true;
    }
}

module.exports = { TestSession, TestIssue };
