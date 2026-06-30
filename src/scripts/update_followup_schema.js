const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

async function updateSchema() {
    const connection = await mysql.createConnection(config);
    try {
        console.log('Updating schema to support persistent follow-ups...');

        // 1. Create interaction_history table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS interaction_history (
                id INT AUTO_INCREMENT PRIMARY KEY,
                followup_id INT NOT NULL,
                user_id INT NOT NULL,
                remarks TEXT,
                status VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (followup_id) REFERENCES followups(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        `);

        // 2. Add contact columns to followups if they don't exist (they should, but just in case)
        const [followupCols] = await connection.query('SHOW COLUMNS FROM followups');
        const colNames = followupCols.map(c => c.Field);

        if (!colNames.includes('contact_person')) {
            await connection.query('ALTER TABLE followups ADD COLUMN contact_person VARCHAR(100)');
        }
        if (!colNames.includes('contact_phone')) {
            await connection.query('ALTER TABLE followups ADD COLUMN contact_phone VARCHAR(20)');
        }
        if (!colNames.includes('updated_at')) {
            await connection.query('ALTER TABLE followups ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
        }

        // 3. Optional: Add unique constraint for school_id in followups to ensure one per school
        // We'll handle this in the application logic to avoid breaking existing duplicate data if any.
        // Actually, let's just make it persistent by logic.

        console.log('Schema updated successfully!');
    } catch (err) {
        console.error('Error updating schema:', err);
    } finally {
        await connection.end();
    }
}

updateSchema();
