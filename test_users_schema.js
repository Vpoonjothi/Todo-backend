const mysql = require('mysql2/promise');

async function checkSchema() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Sanjay@1218',
        database: 'Todotest'
    });

    const [rows] = await connection.execute('DESCRIBE users');
    console.log('--- USERS ---');
    console.table(rows);

    process.exit(0);
}

checkSchema();
