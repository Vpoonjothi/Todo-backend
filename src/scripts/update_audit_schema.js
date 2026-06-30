const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../../.env' }); // Adjust path if needed or just hardcode for script

const dbConfig = {
    host: 'localhost',
    user: 'chowthri',
    password: 'chowthri@123',
    database: 'Todo'
};

(async () => {
    try {
        const conn = await mysql.createConnection(dbConfig);
        console.log('Connected to database.');

        // columns: module, action, entity_id, description, user_role (optional, can derive from user)
        // Make edited_user_id nullable if it's not

        const updates = [
            "ALTER TABLE audit_logs ADD COLUMN module VARCHAR(50) DEFAULT NULL",
            "ALTER TABLE audit_logs ADD COLUMN action VARCHAR(50) DEFAULT NULL",
            "ALTER TABLE audit_logs ADD COLUMN entity_id VARCHAR(50) DEFAULT NULL", // Using VARCHAR for flexibility (UUIDs/Ints)
            "ALTER TABLE audit_logs ADD COLUMN description TEXT DEFAULT NULL",
            "ALTER TABLE audit_logs MODIFY COLUMN edited_user_id INT NULL"
        ];

        for (const sql of updates) {
            try {
                await conn.query(sql);
                console.log(`Executed: ${sql}`);
            } catch (err) {
                if (err.code === 'ER_DUP_FIELDNAME') {
                    console.log(`Column already exists, skipping: ${sql}`);
                } else {
                    console.error(`Error executing ${sql}:`, err.message);
                }
            }
        }

        console.log('Schema update complete.');
        conn.end();
    } catch (err) {
        console.error('Database connection failed:', err);
    }
})();
