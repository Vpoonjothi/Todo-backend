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

async function fixAdmin() {
    console.log('Fixing Admin User...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        const hashedPassword = await bcrypt.hash('admin123', 12);
        const targetEmail = 'admin@school.com';
        const targetUsername = 'admin';

        // 1. Check if username 'admin' exists
        const [usersByUsername] = await connection.execute('SELECT id FROM users WHERE username = ?', [targetUsername]);

        if (usersByUsername.length > 0) {
            console.log(`User with username '${targetUsername}' found (ID: ${usersByUsername[0].id}). Updating...`);
            // Update this user to have the correct email and password
            await connection.execute(
                'UPDATE users SET email = ?, password_hash = ?, role = "ADMIN", status = "ACTIVE" WHERE id = ?',
                [targetEmail, hashedPassword, usersByUsername[0].id]
            );
            console.log('User updated successfully.');
        } else {
            console.log(`User with username '${targetUsername}' NOT found. Checking email...`);
            // 2. Check if email 'admin@school.com' exists (should be no based on previous check, but safety first)
            const [usersByEmail] = await connection.execute('SELECT id FROM users WHERE email = ?', [targetEmail]);

            if (usersByEmail.length > 0) {
                console.log(`User with email '${targetEmail}' found (ID: ${usersByEmail[0].id}). Updating...`);
                await connection.execute(
                    'UPDATE users SET username = ?, password_hash = ?, role = "ADMIN", status = "ACTIVE" WHERE id = ?',
                    [targetUsername, hashedPassword, usersByEmail[0].id]
                );
                console.log('User updated successfully.');
            } else {
                console.log('Creating new Admin user...');
                await connection.execute(
                    'INSERT INTO users (full_name, email, username, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)',
                    ['System Admin', targetEmail, targetUsername, hashedPassword, 'ADMIN', 'ACTIVE']
                );
                console.log('New Admin user created.');
            }
        }

        console.log('--- LOGIN CREDENTIALS ---');
        console.log(`Email: ${targetEmail}`);
        console.log('Password: admin123');
        console.log('-------------------------');

    } catch (err) {
        console.error('Failed to fix admin user:', err);
    } finally {
        if (connection) connection.end();
    }
}

fixAdmin();
