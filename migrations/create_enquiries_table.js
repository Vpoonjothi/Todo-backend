const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT) || 3306
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS school_enquiries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    school_name VARCHAR(255) NOT NULL,
    contact_person_name VARCHAR(255),
    mobile_number VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    location VARCHAR(255),
    approx_students INT,
    source VARCHAR(100) DEFAULT 'Website Demo Request',
    status ENUM('PENDING', 'CONTACTED', 'CONVERTED', 'REJECTED') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_mobile (mobile_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function createTable() {
    console.log('🔧 Creating School Enquiries Table...');
    let connection;
    try {
        connection = await mysql.createConnection(config);
        await connection.query(SCHEMA);
        console.log('✅ School Enquiries table created successfully!');
    } catch (err) {
        console.error('❌ Failed to create table:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

createTable();
