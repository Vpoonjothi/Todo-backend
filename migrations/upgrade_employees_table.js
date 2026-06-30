const db = require('../src/config/db');

const UPGRADE_SQL = `
ALTER TABLE employees 
ADD COLUMN email VARCHAR(255) UNIQUE AFTER name,
ADD COLUMN password_hash VARCHAR(255) AFTER email;
`;

// Default password '123456' hashed
const DEFAULT_HASH = '$2a$12$lBM39H.J3Y8n33oPj3FecuYG07rl/5MCu1Kes6xQpRxvsMI8XAD3.';

const SET_DEFAULTS_SQL = `
UPDATE employees 
SET email = CONCAT(REPLACE(LOWER(name), ' ', '.'), '@kiddotodo.com'),
    password_hash = ?
WHERE email IS NULL;
`;

async function runMigration() {
    try {
        console.log('Upgrading employees table...');
        await db.execute(UPGRADE_SQL);
        console.log('Columns added successfully.');

        console.log('Setting default credentials for existing employees...');
        await db.execute(SET_DEFAULTS_SQL, [DEFAULT_HASH]);
        console.log('Defaults set successfully.');

        console.log('Migration completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
