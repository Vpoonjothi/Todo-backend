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

async function inspectUsers() {
    console.log('Inspecting Users...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        console.log('--- User with username "admin" ---');
        const [rows] = await connection.execute('SELECT * FROM users WHERE username = ?', ['admin']);
        if (rows.length > 0) {
            console.log(rows[0]);
        } else {
            console.log('No user with username "admin" found.');
        }

        console.log('\n--- ALL USERS (limit 5) ---');
        const [allRows] = await connection.execute('SELECT id, username, email, role, status FROM users LIMIT 5');
        console.table(allRows);

    } catch (err) {
        console.error('Error:', err);
    } finally {
        if (connection) connection.end();
    }
}

inspectUsers();
