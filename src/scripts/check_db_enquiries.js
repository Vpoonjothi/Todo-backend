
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
    console.log('--- DATABASE DEBUG SCRIPT ---');
    console.log(`Connecting to ${config.database} on ${config.host}...`);

    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('Connected successfully.');

        // 1. Check Table Definition
        console.log('\n--- 1. Checking Table Definition (school_enquiries) ---');
        const [columns] = await connection.execute('DESCRIBE school_enquiries');
        for (const c of columns) {
            console.log(`${c.Field} | ${c.Type} | Null:${c.Null} | Default:${c.Default}`);
        }

        // 2. Check Recent Enquiries
        console.log('\n--- 2. Checking Recent Enquiries (Last 5) ---');
        const [rows] = await connection.execute('SELECT * FROM school_enquiries ORDER BY created_at DESC LIMIT 5');

        if (rows.length === 0) {
            console.log('No enquiries found in the table.');
        } else {
            console.log(`Found ${rows.length} enquiries.`);
            console.log(JSON.stringify(rows[0], null, 2)); // verify keys of first row
        }

    } catch (err) {
        console.error('ERROR:', err.message);
    } finally {
        if (connection) connection.end();
    }
}

run();
