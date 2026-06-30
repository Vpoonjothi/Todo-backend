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

async function listAllUsers() {
    console.log('📋 Listing All Users\n');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        const [users] = await connection.execute(
            'SELECT id, full_name, email, phone, role, status, created_at FROM users ORDER BY created_at DESC'
        );

        if (users.length === 0) {
            console.log('No users found in database.');
            return;
        }

        console.log(`Total Users: ${users.length}\n`);
        console.log('─'.repeat(100));

        users.forEach((user, index) => {
            console.log(`${index + 1}. ${user.full_name}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Phone: ${user.phone || 'N/A'}`);
            console.log(`   Role: ${user.role}`);
            console.log(`   Status: ${user.status}`);
            console.log(`   Created: ${user.created_at}`);
            console.log('─'.repeat(100));
        });

    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        if (connection) await connection.end();
    }
}

listAllUsers();
