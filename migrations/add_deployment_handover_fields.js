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
    { name: 'deployment_url', definition: 'VARCHAR(255) DEFAULT NULL' },
    { name: 'admin_url', definition: 'VARCHAR(255) DEFAULT NULL' },
    { name: 'username', definition: 'VARCHAR(255) DEFAULT NULL' },
    { name: 'password', definition: 'VARCHAR(255) DEFAULT NULL' },
    { name: 'otp_pin', definition: 'VARCHAR(50) DEFAULT NULL' },
    { name: 'environment', definition: "ENUM('Development', 'Testing', 'Staging', 'Production') DEFAULT 'Development'" },
    { name: 'known_issues', definition: 'TEXT DEFAULT NULL' },
    { name: 'additional_instructions', definition: 'TEXT DEFAULT NULL' }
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

async function addDeploymentFields() {
    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('Checking deployment handover columns in deployments table...');

        for (const column of DEPLOYMENT_COLUMNS) {
            const exists = await hasColumn(connection, column.name);
            if (exists) {
                console.log(`- ${column.name}: already exists`);
                continue;
            }

            await connection.execute(`ALTER TABLE deployments ADD COLUMN ${column.name} ${column.definition}`);
            console.log(`- ${column.name}: added`);
        }

        console.log('Deployment handover columns migration completed.');
    } catch (err) {
        console.error('Failed to add columns:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

addDeploymentFields();
