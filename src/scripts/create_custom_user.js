const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const readline = require('readline');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function createCustomUser() {
    console.log('🆕 Create New User\n');
    let connection;

    try {
        // Gather user information
        const full_name = await question('Full Name: ');
        const email = await question('Email: ');
        const phone = await question('Phone (optional): ');
        const password = await question('Password: ');
        const role = await question('Role (ADMIN/USER) [default: USER]: ') || 'USER';
        const status = await question('Status (ACTIVE/INACTIVE) [default: ACTIVE]: ') || 'ACTIVE';

        // Validate required fields
        if (!full_name || !email || !password) {
            console.log('\n❌ Full name, email, and password are required!');
            rl.close();
            return;
        }

        // Validate role
        if (!['ADMIN', 'USER'].includes(role.toUpperCase())) {
            console.log('\n❌ Invalid role! Must be ADMIN or USER.');
            rl.close();
            return;
        }

        // Validate status
        if (!['ACTIVE', 'INACTIVE'].includes(status.toUpperCase())) {
            console.log('\n❌ Invalid status! Must be ACTIVE or INACTIVE.');
            rl.close();
            return;
        }

        connection = await mysql.createConnection(config);

        // Check if user already exists
        const [existing] = await connection.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existing.length > 0) {
            console.log('\n❌ User with this email already exists!');
            rl.close();
            return;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert user
        await connection.execute(
            `INSERT INTO users (full_name, email, username, phone, password_hash, role, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                full_name,
                email,
                email, // username = email
                phone || null,
                hashedPassword,
                role.toUpperCase(),
                status.toUpperCase()
            ]
        );

        console.log('\n✅ User created successfully!');
        console.log('\n📋 User Details:');
        console.log(`   Name: ${full_name}`);
        console.log(`   Email: ${email}`);
        console.log(`   Phone: ${phone || 'N/A'}`);
        console.log(`   Role: ${role.toUpperCase()}`);
        console.log(`   Status: ${status.toUpperCase()}`);
        console.log('\n🔐 Login Credentials:');
        console.log(`   Email: ${email}`);
        console.log(`   Password: ${password}`);

    } catch (err) {
        console.error('\n❌ Failed to create user:', err.message);
    } finally {
        if (connection) await connection.end();
        rl.close();
    }
}

createCustomUser();
