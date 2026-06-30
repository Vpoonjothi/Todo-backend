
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

const PORT = process.env.PORT || 3008;

async function run() {
    console.log('--- DEBUG FULL START ---');

    // 1. Check Schema
    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('DB Connected.');

        const [columns] = await connection.execute('DESCRIBE school_enquiries');
        console.log('SCHEMA (Field : Default):');
        columns.forEach(c => console.log(` - ${c.Field} : ${c.Default} (Null: ${c.Null})`));

    } catch (err) {
        console.error('DB Error:', err.message);
        if (connection) connection.end();
        return;
    }

    // 2. Sending API Request
    console.log(`\nSending POST to http://localhost:${PORT}/api/school-enquiries ...`);
    try {
        const res = await fetch(`http://localhost:${PORT}/api/school-enquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                school_name: "Debug School",
                contact_person_name: "Debug User",
                mobile_number: "9999999999",
                email: "debug@test.com",
                location: "Debug City",
                approx_students: "200",
                source: "DebugScript"
            })
        });

        const json = await res.json();
        console.log('API Response:', res.status, JSON.stringify(json));
    } catch (err) {
        console.error('API Request Failed:', err.message);
    }

    // 3. Check DB for Record
    console.log('\nChecking DB for inserted record...');
    try {
        const [rows] = await connection.execute('SELECT * FROM school_enquiries WHERE email = ?', ['debug@test.com']);
        if (rows.length > 0) {
            console.log('Record FOUND in DB:', JSON.stringify(rows[0], null, 2));
        } else {
            console.log('Record NOT FOUND in DB.');
        }
    } catch (err) {
        console.error('DB Check Failed:', err.message);
    } finally {
        if (connection) connection.end();
    }
}

run();
