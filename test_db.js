const db = require('./src/config/db');
async function test() {
    try {
        const [rows] = await db.execute("SHOW COLUMNS FROM project_history");
        console.log("Project_history table columns:", rows.map(r => r.Field + ' (' + r.Type + ')').join('\n'));
    } catch (err) {
        console.error(err);
    }
    process.exit();
}
test();
