const db = require('../src/config/db');

(async () => {
    try {
        await db.execute("ALTER TABLE bugs MODIFY COLUMN status ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'FIXED', 'READY_FOR_RETESTING', 'VERIFIED', 'CLOSED', 'REOPENED') DEFAULT 'OPEN'");
        console.log('Altered bugs table status enum.');
        await db.execute("ALTER TABLE projects MODIFY COLUMN status ENUM('ASSIGNED', 'DEVELOPER_ACCEPTED', 'DEVELOPMENT_STARTED', 'DEVELOPMENT_COMPLETED', 'READY_FOR_TESTING', 'TESTING_STARTED', 'BUG_REPORTED', 'BUG_FIXED', 'READY_FOR_RETESTING', 'RETESTING', 'TESTING_PENDING', 'APPROVED', 'COMPLETED', 'ON_HOLD', 'CANCELLED', 'IN_REVIEW', 'IN_DEPLOY') DEFAULT 'ASSIGNED'");
        console.log('Altered projects table status enum.');
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
})();
