const mysql = require('mysql2/promise');

async function alterEnum() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Sanjay@1218',
        database: 'Todotest'
    });

    await connection.execute("ALTER TABLE deployments MODIFY COLUMN status ENUM('PENDING', 'SUCCESS', 'FAILED', 'DRAFT', 'UPLOADED') DEFAULT 'PENDING'");
    console.log('Altered deployments table status enum successfully.');
    process.exit(0);
}

alterEnum();
