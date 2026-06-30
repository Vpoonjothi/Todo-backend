const mysql = require('mysql2/promise');
const fs = require('fs');

async function run() {
    let conn;
    try {
        conn = await mysql.createConnection({
            host: 'localhost',
            user: 'chowthri',
            password: 'chowthri@123',
            database: 'Todo'
        });

        const [schema] = await conn.execute('DESCRIBE audit_logs');
        fs.writeFileSync('e:/Projects/Todo/backend/src/scripts/audit_logs_schema.txt', JSON.stringify(schema, null, 2), 'utf8');
        console.log('Schema written to audit_logs_schema.txt');

    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
}

run();
