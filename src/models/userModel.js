const db = require('../config/db');
const bcrypt = require('bcryptjs');

class User {
    static async create({ full_name, email, phone, password, role = 'USER', status = 'ACTIVE' }) {
        const hashedPassword = await bcrypt.hash(password, 12);
        const username = email; // Option A: set username to email
        const sql = 'INSERT INTO users (full_name, email, username, phone, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)';

        const [result] = await db.execute(sql, [full_name, email, username, phone || null, hashedPassword, role, status]);
        return result.insertId;
    }

    static async findByEmail(email) {
        const sql = 'SELECT * FROM users WHERE email = ?';
        const [rows] = await db.execute(sql, [email]);
        return rows[0];
    }

    static async findById(id) {
        const sql = 'SELECT id, full_name, username, profile_picture, email, phone, role, status, created_at, updated_at FROM users WHERE id = ? AND (is_deleted = FALSE OR is_deleted IS NULL)';
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async getAll() {
        const sql = 'SELECT id, full_name, username, profile_picture, email, phone, role, status, created_at, updated_at FROM users WHERE (is_deleted = FALSE OR is_deleted IS NULL) ORDER BY created_at DESC';
        const [rows] = await db.execute(sql);
        return rows;
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        if (data.full_name !== undefined) { fields.push('full_name = ?'); values.push(data.full_name); }
        if (data.profile_picture !== undefined) { fields.push('profile_picture = ?'); values.push(data.profile_picture); }
        if (data.email !== undefined) {
            fields.push('email = ?');
            values.push(data.email);
            fields.push('username = ?');
            values.push(data.email);
        }
        if (data.phone) { fields.push('phone = ?'); values.push(data.phone); }
        if (data.role) { fields.push('role = ?'); values.push(data.role); }
        if (data.status) { fields.push('status = ?'); values.push(data.status); }
        if (data.password) {
            const hashedPassword = await bcrypt.hash(data.password, 12);
            fields.push('password_hash = ?');
            values.push(hashedPassword);
        }

        if (fields.length === 0) return;

        const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
        values.push(id);

        await db.execute(sql, values);
    }

    static async softDelete(id) {
        const sql = 'UPDATE users SET is_deleted = TRUE WHERE id = ?';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }

    static async restore(id) {
        const sql = 'UPDATE users SET is_deleted = FALSE WHERE id = ?';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }

    static async permanentDelete(id) {
        const sql = 'DELETE FROM users WHERE id = ?';
        const [result] = await db.execute(sql, [id]);
        return result.affectedRows > 0;
    }

    static async findDeleted() {
        const sql = 'SELECT id, full_name, username, profile_picture, email, phone, role, status, created_at, updated_at FROM users WHERE is_deleted = TRUE ORDER BY updated_at DESC';
        const [rows] = await db.execute(sql);
        return rows;
    }

    static async comparePassword(candidatePassword, userPasswordHash) {
        return await bcrypt.compare(candidatePassword, userPasswordHash);
    }
}

module.exports = User;
