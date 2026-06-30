const db = require('./src/config/db');

async function testBug() {
    try {
        const sql = `
            INSERT INTO bugs (project_id, module, screen, title, description, expected_result, actual_result, steps_to_reproduce, priority, severity, assigned_to, reporter_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            20, 
            'Authentication', 
            'Login Screen', 
            'Login button is not responding', 
            'Describe the issue in detail...', 
            'What should happen?', 
            null, 
            null, 
            'MEDIUM', 
            'MINOR', 
            null, 
            8
        ];
        
        console.log('Executing with params:', params);
        const [result] = await db.execute(sql, params);
        console.log('Success:', result);
    } catch (e) {
        console.error('Error:', e.message);
    }
    process.exit(0);
}

testBug();
