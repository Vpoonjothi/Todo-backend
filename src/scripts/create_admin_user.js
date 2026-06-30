const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

async function createAdmin() {
    console.log('Creating Admin User...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        // Check if exists again just in case
        const [rows] = await connection.execute('SELECT * FROM users WHERE email = ?', ['admin@school.com']);
        if (rows.length > 0) {
            console.log('Admin user already exists!');
            return;
        }

        const hashedPassword = await bcrypt.hash('admin123', 12);

        const sql = `
            INSERT INTO users (full_name, email, username, password_hash, role, status) 
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        await connection.execute(sql, [
            'System Admin',
            'admin@school.com',
            'admin',
            hashedPassword,
            'ADMIN',
            'ACTIVE'
        ]);

        console.log('SUCCESS: Admin user created.');
        console.log('Email: admin@school.com');
        console.log('Password: admin123');

    } catch (err) {
        console.error('Failed to create admin user:', err);
    } finally {
        if (connection) connection.end();
    }
}

createAdmin();
