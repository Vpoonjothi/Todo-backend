const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    multipleStatements: true
};

const DDL = `
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS interaction_history;
DROP TABLE IF EXISTS followups;
DROP TABLE IF EXISTS schools;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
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

CREATE TABLE schools (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    district VARCHAR(100) NOT NULL,
    board ENUM('CBSE', 'STATE') NOT NULL,
    landline VARCHAR(100),
    mobile VARCHAR(100),
    email VARCHAR(100),
    assigned_user_id INT,
    status ENUM('PENDING', 'CONFIRMED', 'CLOSED') DEFAULT 'PENDING',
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

CREATE TABLE followups (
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

CREATE TABLE interaction_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    followup_id INT NOT NULL,
    user_id INT NOT NULL,
    remarks TEXT,
    status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (followup_id) REFERENCES followups(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE tasks (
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

-- Create default Admin user (password: admin123)
INSERT INTO users (full_name, email, username, password_hash, role, status) 
VALUES ('System Admin', 'admin@school.com', 'admin', '$2a$12$R.3.6..0..0..0..0..0..0..0..0..0..0..0..0..0..0..0', 'ADMIN', 'ACTIVE');
`;

// Note: The hash above is a placeholder. I will use a real hash generation in the script.
// Actually, let's just let the user register or use a simple script that imports bcrypt.

async function resetDb() {
    console.log('Resetting Database Schema...');
    let connection;
    try {
        const bcrypt = require('bcryptjs');
        const hash = await bcrypt.hash('admin123', 12);

        connection = await mysql.createConnection(config);

        // Replace placeholder hash (doing it here to avoid complex template string logic inside DDL variable)
        const finalDDL = DDL.replace(
            `VALUES ('System Admin', 'admin@school.com', 'admin', '$2a$12$R.3.6..0..0..0..0..0..0..0..0..0..0..0..0..0..0..0', 'ADMIN', 'ACTIVE');`,
            `VALUES ('System Admin', 'admin@school.com', 'admin', '${hash}', 'ADMIN', 'ACTIVE');`
        );

        await connection.query(finalDDL);
        console.log('Database successfully reset!');
        console.log('Default Admin Login:');
        console.log('  Email: admin@school.com');
        console.log('  Password: admin123');

    } catch (err) {
        console.error('Failed to reset DB:', err);
    } finally {
        if (connection) connection.end();
    }
}

resetDb();
