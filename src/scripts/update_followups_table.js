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

async function updateTable() {
    console.log('Updating followups table...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        // Add contact_name and contact_phone to followups table
        const sql = `
            ALTER TABLE followups 
            ADD COLUMN contact_person VARCHAR(150),
            ADD COLUMN contact_phone VARCHAR(20);
        `;

        await connection.query(sql);
        console.log('Table followups updated successfully!');

    } catch (err) {
        if (err.code === 'ER_DUP_COLUMN_NAME') {
            console.log('Columns already exist.');
        } else {
            console.error('Failed to update table:', err);
        }
    } finally {
        if (connection) connection.end();
    }
}

updateTable();
