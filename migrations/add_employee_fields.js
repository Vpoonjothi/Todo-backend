const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME || 'todo'
    });

    console.log('Adding employee response columns to projects table...');

    try {
        await connection.execute(`
            ALTER TABLE projects 
            ADD COLUMN employee_comment TEXT AFTER review_file_type,
            ADD COLUMN employee_file VARCHAR(255) AFTER employee_comment,
            ADD COLUMN employee_file_type VARCHAR(20) AFTER employee_file
        `);
        console.log('Columns added successfully.');
    } catch (err) {
        if (err.code === 'ER_DUP_COLUMN') {
            console.log('Columns already exist.');
        } else {
            console.error('Migration failed:', err.message);
        }
    } finally {
        await connection.end();
    }
}

migrate();
