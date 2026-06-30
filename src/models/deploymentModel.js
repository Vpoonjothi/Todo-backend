const db = require('../config/db');

class Deployment {
    static async create({ 
        project_id, build_version, build_number, uploaded_by, deployment_time, release_notes, status,
        deployment_url, admin_url, username, password, otp_pin, environment, known_issues, additional_instructions,
        role_to_test, modules_included, testing_type, browser_recommendation
    }) {
        const sql = `
            INSERT INTO deployments (
                project_id, build_version, build_number, uploaded_by, deployment_time, release_notes, status,
                deployment_url, admin_url, username, password, otp_pin, environment, known_issues, additional_instructions,
                role_to_test, modules_included, testing_type, browser_recommendation
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await db.execute(sql, [
            project_id, build_version, build_number, uploaded_by, deployment_time || null, release_notes || null, status || 'PENDING',
            deployment_url || null, admin_url || null, username || null, password || null, otp_pin || null, 
            environment || 'Development', known_issues || null, additional_instructions || null,
            role_to_test || null, modules_included || null, testing_type || null, browser_recommendation || null
        ]);
        return result.insertId;
    }

    static async getAllByProject(projectId) {
        const sql = `
            SELECT d.*, e.name as uploader_name
            FROM deployments d
            LEFT JOIN employees e ON d.uploaded_by = e.id
            WHERE d.project_id = ?
            ORDER BY d.created_at DESC
        `;
        const [rows] = await db.execute(sql, [projectId]);
        return rows;
    }

    static async updateStatus(id, status) {
        const sql = 'UPDATE deployments SET status = ? WHERE id = ?';
        await db.execute(sql, [status, id]);
    }
}

module.exports = Deployment;
