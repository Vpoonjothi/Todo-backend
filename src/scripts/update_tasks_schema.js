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

async function updateTasksSchema() {
    const connection = await mysql.createConnection(config);
    try {
        console.log('Updating tasks table schema...');

        // 1. Create tasks table if it doesn't exist
        await connection.query(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                school_id INT,
                assigned_user_id INT,
                due_date DATE,
                status ENUM('PENDING', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
                priority ENUM('LOW', 'MEDIUM', 'HIGH') DEFAULT 'MEDIUM',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE SET NULL,
                FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);

        // 2. Add created_by column if it doesn't exist
        const [columns] = await connection.query('SHOW COLUMNS FROM tasks');
        const colNames = columns.map(c => c.Field);

        if (!colNames.includes('created_by')) {
            await connection.query('ALTER TABLE tasks ADD COLUMN created_by INT');
            await connection.query('ALTER TABLE tasks ADD CONSTRAINT fk_tasks_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL');
            console.log('Column created_by added to tasks table.');
        } else {
            console.log('Column created_by already exists.');
        }

        console.log('Tasks schema updated successfully!');
    } catch (err) {
        console.error('Error updating tasks schema:', err);
    } finally {
        await connection.end();
    }
}

updateTasksSchema();
