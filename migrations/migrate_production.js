const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    multipleStatements: true
};

async function migrate() {
    console.log('🚀 Starting Production Database Migration...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        // 1. Core Tables (from init_db.js)
        console.log('📦 Ensuring core tables exist...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                full_name VARCHAR(100),
                username VARCHAR(50) NOT NULL UNIQUE,
                email VARCHAR(100) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                role ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
                status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS schools (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                district VARCHAR(100) NOT NULL,
                board ENUM('CBSE', 'STATE') NOT NULL,
                email VARCHAR(100),
                assigned_user_id INT,
                status ENUM('PENDING', 'CONFIRMED', 'CLOSED') DEFAULT 'PENDING',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL
            );
            CREATE TABLE IF NOT EXISTS followups (
                id INT AUTO_INCREMENT PRIMARY KEY,
                school_id INT NOT NULL,
                user_id INT NOT NULL,
                remarks TEXT NOT NULL,
                outcome_status ENUM('PENDING', 'CONFIRMED', 'CLOSED') NOT NULL,
                next_followup_date DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
            CREATE TABLE IF NOT EXISTS interaction_history (
                id INT AUTO_INCREMENT PRIMARY KEY,
                followup_id INT NOT NULL,
                user_id INT NOT NULL,
                remarks TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (followup_id) REFERENCES followups(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                edited_by_id INT NOT NULL,
                edited_user_id INT NOT NULL,
                field_name VARCHAR(100) NOT NULL,
                old_value TEXT,
                new_value TEXT,
                edited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (edited_by_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (edited_user_id) REFERENCES users(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            CREATE TABLE IF NOT EXISTS tasks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                school_id INT,
                assigned_user_id INT,
                due_date DATE,
                status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED') DEFAULT 'PENDING',
                priority ENUM('LOW', 'MEDIUM', 'HIGH') DEFAULT 'MEDIUM',
                created_by INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE SET NULL,
                FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
            );
        `);

        // 2. Add Premium Columns to Schools
        console.log('💎 Adding premium columns to schools...');
        const [schoolCols] = await connection.query('SHOW COLUMNS FROM schools');
        const schoolColNames = schoolCols.map(c => c.Field);
        if (!schoolColNames.includes('is_premium')) {
            await connection.query('ALTER TABLE schools ADD COLUMN is_premium TINYINT(1) NOT NULL DEFAULT 0');
        }

        // 3. New Modules: Enquiries & Appointments
        console.log('📅 Creating Enquiries & Appointments tables...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS school_enquiries (
                id INT AUTO_INCREMENT PRIMARY KEY,
                school_name VARCHAR(255) NOT NULL,
                contact_person VARCHAR(100),
                phone VARCHAR(20),
                status VARCHAR(50) DEFAULT 'PENDING',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS appointments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                school_id INT NOT NULL,
                user_id INT NOT NULL,
                followup_id INT NOT NULL,
                visit_date DATETIME NOT NULL,
                status ENUM('UPCOMING', 'COMPLETED', 'CANCELLED') DEFAULT 'UPCOMING',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (followup_id) REFERENCES followups(id) ON DELETE CASCADE
            );
        `);

        // 4. Employee Module
        console.log('👥 Creating Employees table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS employees (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE,
                password_hash VARCHAR(255),
                position VARCHAR(255),
                status ENUM('ACTIVE', 'INACTIVE') DEFAULT 'ACTIVE',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            );
        `);

        // 5. Update Tasks table for Employees
        console.log('📝 Linking Tasks to Employees...');
        const [taskCols] = await connection.query('SHOW COLUMNS FROM tasks');
        const taskColNames = taskCols.map(c => c.Field);
        if (!taskColNames.includes('employee_id')) {
            await connection.query('ALTER TABLE tasks ADD COLUMN employee_id BIGINT NULL');
            await connection.query('ALTER TABLE tasks ADD CONSTRAINT fk_task_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL');
        }

        // 6. Projects Module
        console.log('🏗️ Creating Projects table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS projects (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                employee_id BIGINT NOT NULL,
                status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
            );
        `);

        // 7. General Fixes (Soft Delete & Timestamps)
        console.log('🛠️ Adding support columns (is_deleted, updated_at) to all tables...');
        const [tables] = await connection.execute('SHOW TABLES');
        for (const table of tables) {
            const tableName = Object.values(table)[0];
            const [cols] = await connection.execute(`SHOW COLUMNS FROM ${tableName}`);
            const colNames = cols.map(c => c.Field);

            if (!colNames.includes('is_deleted')) {
                await connection.execute(`ALTER TABLE ${tableName} ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE`);
            }
            if (!colNames.includes('updated_at') && tableName !== 'employees' && tableName !== 'projects') {
                await connection.execute(`ALTER TABLE ${tableName} ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`);
            }
        }

        console.log('✅ Migration completed successfully!');
    } catch (err) {
        console.error('❌ Migration failed:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

migrate();
