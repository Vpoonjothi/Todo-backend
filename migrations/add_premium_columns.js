const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

const PREMIUM_COLUMNS = [
    { name: 'is_premium', definition: 'TINYINT(1) NOT NULL DEFAULT 0' },
    { name: 'campuses', definition: 'INT DEFAULT NULL' },
    { name: 'no_of_states', definition: 'INT DEFAULT NULL' },
    { name: 'total_cities', definition: 'INT DEFAULT NULL' },
    { name: 'no_of_students', definition: 'INT DEFAULT NULL' }
];

async function hasColumn(connection, columnName) {
    const [rows] = await connection.execute(
        `SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'schools' AND COLUMN_NAME = ?`,
        [config.database, columnName]
    );
    return rows.length > 0;
}

async function addPremiumColumns() {
    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('Checking premium columns in schools table...');

        for (const column of PREMIUM_COLUMNS) {
            const exists = await hasColumn(connection, column.name);
            if (exists) {
                console.log(`- ${column.name}: already exists`);
                continue;
            }

            await connection.execute(`ALTER TABLE schools ADD COLUMN ${column.name} ${column.definition}`);
            console.log(`- ${column.name}: added`);
        }

        console.log('Premium columns migration completed.');
    } catch (err) {
        console.error('Failed to add premium columns:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

addPremiumColumns();
