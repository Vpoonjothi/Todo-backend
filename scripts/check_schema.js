const mysql = require('mysql2/promise');

async function checkSchema() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Sanjay@1218',
        database: 'Todotest'
    });

    const [rows1] = await connection.execute('DESCRIBE deployments');
    console.log('--- DEPLOYMENTS ---');
    console.log(rows1.find(r => r.Field === 'status'));

    const [rows2] = await connection.execute('DESCRIBE projects');
    console.log('\n--- PROJECTS ---');
    console.log(rows2.find(r => r.Field === 'status'));

    process.exit(0);
}

checkSchema();
