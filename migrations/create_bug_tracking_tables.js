const db = require('../src/config/db');

async function migrate() {
    console.log('Starting migration for bug tracking tables...');

    try {
        // 1. Create bugs table
        await db.execute(`
            CREATE TABLE IF NOT EXISTS bugs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                module VARCHAR(255),
                screen VARCHAR(255),
                title VARCHAR(255) NOT NULL,
                description TEXT,
                expected_result TEXT,
                actual_result TEXT,
                steps_to_reproduce TEXT,
                priority ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW') DEFAULT 'MEDIUM',
                severity ENUM('CRITICAL', 'MAJOR', 'MINOR', 'TRIVIAL') DEFAULT 'MINOR',
                status ENUM('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'FIXED', 'READY_FOR_RETESTING', 'VERIFIED', 'CLOSED', 'REOPENED', 'PENDING') DEFAULT 'OPEN',
                assigned_to INT,
                reporter_id INT NOT NULL,
                is_deleted BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
                FOREIGN KEY (assigned_to) REFERENCES employees(id) ON DELETE SET NULL,
                FOREIGN KEY (reporter_id) REFERENCES employees(id) ON DELETE CASCADE
            )
        `);
        console.log('bugs table created successfully.');

        // 2. Create bug attachments table
        await db.execute(`
            CREATE TABLE IF NOT EXISTS bug_attachments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                bug_id INT NOT NULL,
                comment_id INT, 
                file_url VARCHAR(255) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                file_type VARCHAR(50),
                uploader_id INT NOT NULL,
                uploader_role ENUM('DEVELOPER', 'TESTER', 'ADMIN', 'EMPLOYEE') DEFAULT 'TESTER',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (bug_id) REFERENCES bugs(id) ON DELETE CASCADE
            )
        `);
        console.log('bug_attachments table created successfully.');

        // 3. Create bug comments table
        await db.execute(`
            CREATE TABLE IF NOT EXISTS bug_comments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                bug_id INT NOT NULL,
                comment TEXT NOT NULL,
                user_id INT NOT NULL,
                user_role ENUM('DEVELOPER', 'TESTER', 'ADMIN', 'EMPLOYEE') DEFAULT 'TESTER',
                old_status VARCHAR(50),
                new_status VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (bug_id) REFERENCES bugs(id) ON DELETE CASCADE
            )
        `);
        console.log('bug_comments table created successfully.');

        console.log('Migration completed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
