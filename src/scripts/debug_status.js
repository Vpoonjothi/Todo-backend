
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

async function run() {
    let connection;
    try {
        connection = await mysql.createConnection(config);

        console.log('--- SCHEMA CHECK ---');
        // Check status column
        const [columns] = await connection.execute("SHOW COLUMNS FROM school_enquiries LIKE 'status'");
        console.log('STATUS COL:', JSON.stringify(columns, null, 2));

        console.log('--- DATA CHECK ---');
        // Check last inserted
        const [rows] = await connection.execute('SELECT id, status FROM school_enquiries ORDER BY created_at DESC LIMIT 1');
        console.log('LATEST ROW:', JSON.stringify(rows, null, 2));

    } catch (err) {
        console.error(err);
    } finally {
        if (connection) connection.end();
    }
}

run();
