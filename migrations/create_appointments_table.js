const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    school_id INT NOT NULL,
    user_id INT NOT NULL,
    followup_id INT NOT NULL,
    visit_date DATETIME NOT NULL,
    contact_person VARCHAR(100),
    contact_phone VARCHAR(50),
    status ENUM('UPCOMING', 'COMPLETED', 'CANCELLED') DEFAULT 'UPCOMING',
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (followup_id) REFERENCES followups(id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_followup_appointment (followup_id),
    INDEX idx_school (school_id),
    INDEX idx_user (user_id),
    INDEX idx_visit_date (visit_date),
    INDEX idx_status (status)
);
`;

async function createTable() {
    console.log('🔧 Creating Appointments Table...');
    let connection;
    try {
        connection = await mysql.createConnection(config);
        await connection.query(SCHEMA);
        console.log('✅ Appointments table created successfully!');
    } catch (err) {
        console.error('❌ Failed to create table:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

createTable();
