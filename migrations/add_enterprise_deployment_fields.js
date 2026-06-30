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

const DEPLOYMENT_COLUMNS = [
    { name: 'role_to_test', definition: 'VARCHAR(100) DEFAULT NULL' },
    { name: 'testing_type', definition: 'VARCHAR(100) DEFAULT NULL' },
    { name: 'browser_recommendation', definition: 'VARCHAR(100) DEFAULT NULL' },
    { name: 'modules_included', definition: 'TEXT DEFAULT NULL' }
];

async function hasColumn(connection, columnName) {
    const [rows] = await connection.execute(
        `SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'deployments' AND COLUMN_NAME = ?`,
        [config.database, columnName]
    );
    return rows.length > 0;
}

async function addEnterpriseFields() {
    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('Checking enterprise deployment columns in deployments table...');

        for (const column of DEPLOYMENT_COLUMNS) {
            const exists = await hasColumn(connection, column.name);
            if (exists) {
                console.log(`- ${column.name}: already exists`);
                continue;
            }

            await connection.execute(`ALTER TABLE deployments ADD COLUMN ${column.name} ${column.definition}`);
            console.log(`- ${column.name}: added`);
        }

        console.log('Enterprise deployment columns migration completed.');
    } catch (err) {
        console.error('Failed to add columns:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

addEnterpriseFields();
