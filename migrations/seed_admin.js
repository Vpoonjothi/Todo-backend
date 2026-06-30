const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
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

/**
 * Production-safe admin seeder
 * Creates default admin user ONLY if no admin exists
 */
async function seedAdmin() {
    console.log('🌱 Seeding Admin User...');
    let connection;

    try {
        connection = await mysql.createConnection(config);

        // Check if any admin user already exists
        const [admins] = await connection.execute(
            "SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1"
        );

        if (admins.length > 0) {
            console.log('⚠️  Admin user already exists. Skipping seeding.');
            console.log('ℹ️  Use your existing admin credentials to login.');
            return;
        }

        // Create default admin user
        const defaultEmail = 'admin@school.com';
        const defaultPassword = 'admin123';
        const hashedPassword = await bcrypt.hash(defaultPassword, 12);

        await connection.execute(
            `INSERT INTO users (full_name, email, username, password_hash, role, status) 
             VALUES (?, ?, ?, ?, 'ADMIN', 'ACTIVE')`,
            ['System Admin', defaultEmail, defaultEmail, hashedPassword]
        );

        console.log('✅ Default admin user created successfully!');
        console.log('');
        console.log('📧 Login Credentials:');
        console.log('   Email:    admin@school.com');
        console.log('   Password: admin123');
        console.log('');
        console.log('⚠️  IMPORTANT: Change the password after first login!');

    } catch (err) {
        console.error('❌ Failed to seed admin user:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

seedAdmin();
