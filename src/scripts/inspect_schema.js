const mysql = require('mysql2/promise');

async function run() {
    let conn;
    try {
        conn = await mysql.createConnection({
            host: 'localhost',
            user: 'chowthri',
            password: 'chowthri@123',
            database: 'Todo'
        });

        const fs = require('fs');
        let output = '';

        const [schools] = await conn.execute("DESCRIBE schools");
        const schoolStatus = schools.find(c => c.Field === 'status');
        output += `SCHOOLS STATUS: ${schoolStatus ? schoolStatus.Type : 'NOT FOUND'}\n`;

        const [followups] = await conn.execute("DESCRIBE followups");
        const followupStatus = followups.find(c => c.Field === 'outcome_status');
        output += `FOLLOWUPS STATUS: ${followupStatus ? followupStatus.Type : 'NOT FOUND'}\n`;

        const [enquiries] = await conn.execute("DESCRIBE school_enquiries");
        const enquiryStatus = enquiries.find(c => c.Field === 'status');
        output += `ENQUIRIES STATUS: ${enquiryStatus ? enquiryStatus.Type : 'NOT FOUND'}\n`;

        fs.writeFileSync('e:/Projects/Todo/backend/src/scripts/schema_output.txt', output, 'utf8');
        console.log('Output written to schema_output.txt');

    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
}

run();
