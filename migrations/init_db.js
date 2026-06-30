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

/**
 * Production-safe database initialization script
 * Creates tables ONLY if they don't exist (no data loss)
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100),
    username VARCHAR(50) NOT NULL UNIQUE,
    profile_picture VARCHAR(255),
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

CREATE TABLE IF NOT EXISTS schools (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    district VARCHAR(100) NOT NULL,
    board ENUM('CBSE', 'STATE') NOT NULL,
    landline VARCHAR(100),
    mobile VARCHAR(100),
    email VARCHAR(100),
    assigned_user_id INT,
    is_premium TINYINT(1) NOT NULL DEFAULT 0,
    status ENUM('PENDING', 'CONFIRMED', 'CLOSED') DEFAULT 'PENDING',
    campuses INT DEFAULT NULL,
    no_of_states INT DEFAULT NULL,
    total_cities INT DEFAULT NULL,
    no_of_students INT DEFAULT NULL,
    next_followup_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_name_district (name, district),
    UNIQUE KEY unique_email (email),
    UNIQUE KEY unique_mobile (mobile),
    UNIQUE KEY unique_landline (landline),
    INDEX idx_filters (board, status, district),
    INDEX idx_assigned (assigned_user_id)
);

CREATE TABLE IF NOT EXISTS followups (
    id INT AUTO_INCREMENT PRIMARY KEY,
    school_id INT NOT NULL,
    user_id INT NOT NULL,
    remarks TEXT NOT NULL,
    outcome_status ENUM('PENDING', 'CONFIRMED', 'CLOSED') NOT NULL,
    next_followup_date DATE,
    contact_person VARCHAR(100),
    contact_phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_school_history (school_id, created_at DESC)
);

CREATE TABLE IF NOT EXISTS interaction_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    followup_id INT NOT NULL,
    user_id INT NOT NULL,
    remarks TEXT,
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (followup_id) REFERENCES followups(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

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
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_assigned (assigned_user_id, status),
    INDEX idx_due_date (due_date)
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
    FOREIGN KEY (edited_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_edited_user (edited_user_id),
    INDEX idx_edited_by (edited_by_id),
    INDEX idx_edited_at (edited_at),
    INDEX idx_field_name (field_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;


async function initDatabase() {
    console.log('🔧 Initializing Database Schema...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        // Execute schema creation
        await connection.query(SCHEMA);

        console.log('✅ Database schema initialized successfully!');
        console.log('📋 Tables verified (created if missing):');
        console.log('   - users');
        console.log('   - schools');
        console.log('   - followups');
        console.log('   - interaction_history');
        console.log('   - tasks');
        console.log('   - audit_logs');

    } catch (err) {
        console.error('❌ Failed to initialize database:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

initDatabase();
