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

async function updateEnum() {
    console.log('Updating Enums...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        await connection.query("ALTER TABLE followups MODIFY COLUMN outcome_status ENUM('PENDING', 'CONFIRMED', 'CLOSED', 'COMPLETED') NOT NULL");
        await connection.query("ALTER TABLE schools MODIFY COLUMN status ENUM('PENDING', 'CONFIRMED', 'CLOSED', 'COMPLETED') DEFAULT 'PENDING'");

        console.log('Enums updated successfully!');

    } catch (err) {
        console.error('Failed to update enums:', err);
    } finally {
        if (connection) connection.end();
    }
}

updateEnum();
