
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
        const [columns] = await connection.execute('DESCRIBE school_enquiries');
        columns.forEach(c => console.log(`${c.Field} | ${c.Type}`));
    } catch (err) {
        console.error(err);
    } finally {
        if (connection) connection.end();
    }
}
run();
