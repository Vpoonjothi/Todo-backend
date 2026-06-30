const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../../.env') });

async function checkConnection(user, password) {
    const config = {
        host: process.env.DB_HOST,
        user: user,
        password: password,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    };

    console.log(`Testing connection for user: ${user}...`);
    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log(`SUCCESS: Connected with user '${user}'`);

        const [rows] = await connection.execute('SELECT * FROM users WHERE email = ?', ['admin@school.com']);
        if (rows.length === 0) {
            console.log('  Admin user NOT FOUND.');
        } else {
            console.log('  Admin user FOUND.');
            const userParams = rows[0];
            const isMatch = await bcrypt.compare('admin123', userParams.password_hash);
            console.log(`  Password 'admin123' match: ${isMatch}`);
        }
        return true;
    } catch (err) {
        console.log(`FAILED: Could not connect with user '${user}'. Error: ${err.message}`);
        return false;
    } finally {
        if (connection) connection.end();
    }
}

async function run() {
    // Try env credentials
    let success = await checkConnection(process.env.DB_USER, process.env.DB_PASS);

    // If failed, try root/admin123
    if (!success) {
        console.log('\nRetrying with fallback credentials (root/admin123)...');
        success = await checkConnection('root', 'admin123');
        if (success) {
            console.log('\nRECOMMENDATION: Update .env file to use DB_USER=root and DB_PASS=admin123');
        }
    }

    // If failed, try root with empty password
    if (!success) {
        console.log('\nRetrying with fallback credentials (root/empty)...');
        success = await checkConnection('root', '');
        if (success) {
            console.log('\nRECOMMENDATION: Update .env file to use DB_USER=root and DB_PASS= (empty)');
        }
    }
}

run();
