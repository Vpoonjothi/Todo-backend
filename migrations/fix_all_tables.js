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

async function fixAllTables() {
    console.log('🔧 Final push to fix all missing columns...');
    let connection;
    try {
        connection = await mysql.createConnection(config);
        const [tables] = await connection.execute('SHOW TABLES');
        
        for (const table of tables) {
            const tableName = Object.values(table)[0];
            console.log(`--- Checking table: ${tableName} ---`);
            const [cols] = await connection.execute(`SHOW COLUMNS FROM ${tableName}`);
            const colNames = cols.map(c => c.Field);

            if (!colNames.includes('is_deleted')) {
                await connection.execute(`ALTER TABLE ${tableName} ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE`);
                console.log(`✅ Added is_deleted to ${tableName}`);
            }
            if (!colNames.includes('updated_at')) {
                await connection.execute(`ALTER TABLE ${tableName} ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`);
                console.log(`✅ Added updated_at to ${tableName}`);
            }
        }

        console.log('🎉 All tables now have is_deleted and updated_at columns!');
    } catch (err) {
        console.error('❌ Failed to fix tables:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

fixAllTables();
