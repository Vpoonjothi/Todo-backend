const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'chowthri',
    password: process.env.DB_PASS || 'chowthri@123',
    database: process.env.DB_NAME || 'Todo',
    port: process.env.DB_PORT || 3306
};

async function inspect() {
    let connection;
    try {
        connection = await mysql.createConnection(config);
        const [columns] = await connection.query('DESCRIBE projects');
        console.log('COLUMNS:', JSON.stringify(columns.slice(0, 5), null, 2));
    } catch (err) {
        console.error('ERROR:', err.message);
    } finally {
        if (connection) connection.end();
    }
}

inspect();
