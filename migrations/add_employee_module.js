const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

const EMPLOYEES_SCHEMA = `
CREATE TABLE IF NOT EXISTS employees (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    position VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
`;

const ADD_EMPLOYEE_ID_TO_TASKS = `
ALTER TABLE tasks ADD COLUMN employee_id BIGINT NULL;
`;

const ADD_FOREIGN_KEY = `
ALTER TABLE tasks ADD CONSTRAINT fk_task_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
`;

async function migrate() {
    console.log('🔧 Running Employee Module Migration...');
    let connection;
    try {
        connection = await mysql.createConnection(config);
        
        console.log('Creating employees table...');
        await connection.query(EMPLOYEES_SCHEMA);
        console.log('✅ Employees table created.');

        console.log('Adding employee_id to tasks table...');
        // Check if column already exists to avoid error
        const [columns] = await connection.query('SHOW COLUMNS FROM tasks LIKE "employee_id"');
        if (columns.length === 0) {
            await connection.query(ADD_EMPLOYEE_ID_TO_TASKS);
            await connection.query(ADD_FOREIGN_KEY);
            console.log('✅ tasks table updated.');
        } else {
            console.log('ℹ️ employee_id column already exists in tasks table.');
        }

        console.log('🎉 Migration completed successfully!');
    } catch (err) {
        console.error('❌ Migration failed:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

migrate();
