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

async function fixColumns() {
    console.log('🔧 Fixing missing columns in tables...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        // 1. Fix Users Table
        console.log('--- Updating users table ---');
        const [userCols] = await connection.execute('SHOW COLUMNS FROM users');
        const userColNames = userCols.map(c => c.Field);

        if (!userColNames.includes('updated_at')) {
            await connection.execute('ALTER TABLE users ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
            console.log('✅ Added updated_at to users');
        }
        if (!userColNames.includes('is_deleted')) {
            await connection.execute('ALTER TABLE users ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE');
            console.log('✅ Added is_deleted to users');
        }

        // 2. Fix Schools Table
        console.log('--- Updating schools table ---');
        const [schoolCols] = await connection.execute('SHOW COLUMNS FROM schools');
        const schoolColNames = schoolCols.map(c => c.Field);

        if (!schoolColNames.includes('is_deleted')) {
            await connection.execute('ALTER TABLE schools ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE');
            console.log('✅ Added is_deleted to schools');
        }

        console.log('🎉 Database columns synchronized successfully!');
    } catch (err) {
        console.error('❌ Failed to fix columns:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

fixColumns();
