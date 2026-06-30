const db = require('../config/db');
const bcrypt = require('bcryptjs');

class Employee {
    static async create({ name, email, password, position, role, username, mobile, employee_code }) {
        const hashedPassword = await bcrypt.hash(password, 12);
        const sql = 'INSERT INTO employees (name, email, password_hash, position, role, username, mobile, employee_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
        const [result] = await db.execute(sql, [name, email, hashedPassword, position || null, role || 'DEVELOPER', username || null, mobile || null, employee_code || null]);
        return result.insertId;
    }

    static async getAll() {
        const sql = 'SELECT id, name, email, position, role, username, mobile, employee_code, status, created_at FROM employees ORDER BY created_at DESC';
        const [rows] = await db.execute(sql);
        return rows;
    }

    static async findById(id) {
        const sql = 'SELECT id, name, email, position, role, username, mobile, employee_code, status, created_at FROM employees WHERE id = ?';
        const [rows] = await db.execute(sql, [id]);
        return rows[0];
    }

    static async findByEmail(email) {
        const sql = 'SELECT * FROM employees WHERE email = ?';
        const [rows] = await db.execute(sql, [email]);
        return rows[0];
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
        if (data.email !== undefined) { fields.push('email = ?'); values.push(data.email); }
        if (data.position !== undefined) { fields.push('position = ?'); values.push(data.position); }
        if (data.role !== undefined) { fields.push('role = ?'); values.push(data.role); }
        
        if (data.password) {
            const hashedPassword = await bcrypt.hash(data.password, 12);
            fields.push('password_hash = ?');
            values.push(hashedPassword);
        }

        if (fields.length === 0) return;

        const sql = `UPDATE employees SET ${fields.join(', ')} WHERE id = ?`;
        values.push(id);

        await db.execute(sql, values);
    }

    static async delete(id) {
        throw new Error("Hard deletion of employees is not allowed. Please use updateStatus instead.");
    }

    static async updateStatus(id, status) {
        const sql = 'UPDATE employees SET status = ? WHERE id = ?';
        await db.execute(sql, [status, id]);
    }

    static async getActiveProjectCount(id) {
        const sql = 'SELECT COUNT(*) as count FROM projects WHERE employee_id = ? AND status != "DONE" AND (is_deleted = 0 OR is_deleted IS NULL)';
        const [rows] = await db.execute(sql, [id]);
        return rows[0].count;
    }

    static async reassignProjectsAndTasks(oldEmployeeId, newEmployeeId, adminId) {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // Log reassignment for projects
            const getProjectsSql = 'SELECT id FROM projects WHERE employee_id = ? AND status != "DONE" AND (is_deleted = 0 OR is_deleted IS NULL)';
            const [projects] = await connection.execute(getProjectsSql, [oldEmployeeId]);
            
            for (const proj of projects) {
                const logSql = `INSERT INTO audit_logs (edited_by_id, field_name, old_value, new_value, module, action, entity_id, description, edited_at) 
                                VALUES (?, 'employee_id', ?, ?, 'PROJECT', 'REASSIGN', ?, 'Employee Resigned', NOW())`;
                await connection.execute(logSql, [adminId, oldEmployeeId, newEmployeeId, proj.id]);
            }

            // Reassign active projects
            const updateProjectsSql = 'UPDATE projects SET employee_id = ? WHERE employee_id = ? AND status != "DONE" AND (is_deleted = 0 OR is_deleted IS NULL)';
            await connection.execute(updateProjectsSql, [newEmployeeId, oldEmployeeId]);

            // Reassign active tasks
            const updateTasksSql = 'UPDATE tasks SET employee_id = ? WHERE employee_id = ? AND status != "DONE"';
            await connection.execute(updateTasksSql, [newEmployeeId, oldEmployeeId]);

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    static async comparePassword(candidatePassword, userPasswordHash) {
        return await bcrypt.compare(candidatePassword, userPasswordHash);
    }
}

module.exports = Employee;
