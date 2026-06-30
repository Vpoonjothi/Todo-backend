const db = require('./src/config/db');
const Project = require('./src/models/projectModel');
const Bug = require('./src/models/bugModel');

async function testFull() {
    try {
        const projectId = 20;
        const reporterId = 8;
        const title = 'Test bug';
        
        console.log('Testing Project.logTimeline');
        await Project.logTimeline(projectId, 'BUG_REPORTED', `Bug Reported: ${title}`, reporterId, 'TESTER');
        console.log('Project.logTimeline success');
        
        console.log('Testing Bug.addAttachment');
        await Bug.addAttachment(4, null, '/uploads/bugs/test.jpg', 'test.jpg', 'image/jpeg', reporterId, 'TESTER');
        console.log('Bug.addAttachment success');
    } catch (e) {
        console.error('Error:', e.message);
    }
    process.exit(0);
}

testFull();
