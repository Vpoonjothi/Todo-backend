const mysql = require('mysql2/promise');

async function checkProjects() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'Sanjay@1218',
        database: 'Todotest'
    });

    const [projects] = await connection.execute('SELECT id, title, employee_id, tester_id, status FROM projects');
    console.log('--- ALL PROJECTS ---');
    console.table(projects);

    process.exit(0);
}

checkProjects();
