const db = require('../config/db');

async function runMigration() {
    try {
        console.log('Starting Phase 2 Database Migrations...');

        // 1. Update ENUMs for bugs table using MODIFY COLUMN
        console.log('Updating bugs table enums...');
        // Priority
        await db.query(`ALTER TABLE bugs MODIFY COLUMN priority ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW') DEFAULT 'MEDIUM'`);
        // Severity
        await db.query(`ALTER TABLE bugs MODIFY COLUMN severity ENUM('BLOCKER', 'MAJOR', 'MINOR', 'COSMETIC') DEFAULT 'MINOR'`);
        // Status
        await db.query(`ALTER TABLE bugs MODIFY COLUMN status ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'FIXED', 'READY_FOR_RETESTING', 'VERIFIED', 'CLOSED', 'REOPENED') DEFAULT 'OPEN'`);
        
        // Add closed_date to bugs if it doesn't exist
        try {
            await db.query(`ALTER TABLE bugs ADD COLUMN closed_date DATETIME NULL`);
            console.log('Added closed_date to bugs.');
        } catch (e) {
            if (e.code !== 'ER_DUP_FIELDNAME') console.error('Error adding closed_date:', e);
        }

        // 2. Deployments Table
        console.log('Creating deployments table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS deployments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                build_version VARCHAR(50) NOT NULL,
                build_number VARCHAR(50) NOT NULL,
                uploaded_by INT NOT NULL,
                uploaded_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                deployment_time DATETIME NULL,
                release_notes TEXT,
                status ENUM('PENDING', 'SUCCESS', 'FAILED') DEFAULT 'PENDING',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            )
        `);

        // 3. Project Timeline Table
        console.log('Creating project_timeline table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS project_timeline (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                action VARCHAR(100) NOT NULL,
                description TEXT,
                created_by INT NULL,
                created_role VARCHAR(50) NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            )
        `);

        // 4. Project Conversations Table
        console.log('Creating project_conversations table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS project_conversations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                message TEXT NOT NULL,
                user_id INT NOT NULL,
                user_role VARCHAR(50) NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            )
        `);

        // 5. Conversation Attachments Table
        console.log('Creating conversation_attachments table...');
        await db.query(`
            CREATE TABLE IF NOT EXISTS conversation_attachments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                conversation_id INT NOT NULL,
                file_url VARCHAR(255) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                file_type VARCHAR(100),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (conversation_id) REFERENCES project_conversations(id) ON DELETE CASCADE
            )
        `);

        // 6. Support multiple attachments per bug
        // (bug_attachments already exists from Phase 1, but we ensure it can handle various types)

        console.log('Phase 2 Database Migrations completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

runMigration();
