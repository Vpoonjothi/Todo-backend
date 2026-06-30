const db = require('../src/config/db');

(async () => {
    try {
        await db.execute("UPDATE projects SET status = 'ASSIGNED' WHERE status = 'TODO'");
        await db.execute("UPDATE projects SET status = 'DEVELOPMENT_STARTED' WHERE status = 'IN_PROGRESS'");
        console.log('Updated legacy statuses');
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
})();
