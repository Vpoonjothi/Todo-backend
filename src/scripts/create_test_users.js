const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

/**
 * Test users to create
 * You can modify this array to add/remove users
 */
const testUsers = [
    {
        full_name: 'John Doe',
        email: 'john@example.com',
        phone: '9876543210',
        password: 'password123',
        role: 'USER',
        status: 'ACTIVE'
    },
    {
        full_name: 'Jane Smith',
        email: 'jane@example.com',
        phone: '9876543211',
        password: 'password123',
        role: 'USER',
        status: 'ACTIVE'
    },
    {
        full_name: 'Sarah Williams',
        email: 'sarah@example.com',
        phone: '9876543212',
        password: 'password123',
        role: 'USER',
        status: 'ACTIVE'
    },
    {
        full_name: 'Test Admin',
        email: 'testadmin@example.com',
        phone: '9876543213',
        password: 'password123',
        role: 'ADMIN',
        status: 'ACTIVE'
    },
    {
        full_name: 'Mike Johnson',
        email: 'mike@example.com',
        phone: '9876543214',
        password: 'password123',
        role: 'USER',
        status: 'ACTIVE'
    }
];

async function createTestUsers() {
    console.log('🌱 Creating Test Users...\n');
    let connection;

    try {
        connection = await mysql.createConnection(config);

        let created = 0;
        let skipped = 0;

        for (const user of testUsers) {
            // Check if user already exists
            const [existing] = await connection.execute(
                'SELECT id FROM users WHERE email = ?',
                [user.email]
            );

            if (existing.length > 0) {
                console.log(`⏭️  Skipped: ${user.email} (already exists)`);
                skipped++;
                continue;
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(user.password, 12);

            // Insert user
            await connection.execute(
                `INSERT INTO users (full_name, email, username, phone, password_hash, role, status) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    user.full_name,
                    user.email,
                    user.email, // username = email
                    user.phone,
                    hashedPassword,
                    user.role,
                    user.status
                ]
            );

            console.log(`✅ Created: ${user.full_name} (${user.email}) - Role: ${user.role}`);
            created++;
        }

        console.log('\n📊 Summary:');
        console.log(`   ✅ Created: ${created} user(s)`);
        console.log(`   ⏭️  Skipped: ${skipped} user(s)`);

        if (created > 0) {
            console.log('\n🔐 Default Password for all test users: password123');
            console.log('⚠️  Remember to change passwords after first login!\n');

            console.log('📋 Test User Credentials:');
            console.log('─'.repeat(60));
            testUsers.forEach(user => {
                console.log(`   Email: ${user.email.padEnd(30)} Role: ${user.role}`);
            });
            console.log('─'.repeat(60));
        }

    } catch (err) {
        console.error('❌ Failed to create test users:', err.message);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

createTestUsers();
