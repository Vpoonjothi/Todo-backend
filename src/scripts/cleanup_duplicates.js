const mysql = require('mysql2/promise');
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

async function cleanupDuplicates() {
    console.log('🧹 Starting Duplicate Cleanup Process...');
    let connection;
    try {
        connection = await mysql.createConnection(config);

        // ---------------------------------------------------------
        // 1. CLEANUP BY PHONE
        // ---------------------------------------------------------
        console.log('🔍 Checking for duplicate Phones...');
        const [duplicatePhones] = await connection.query(`
            SELECT phone, COUNT(*) as count 
            FROM schools 
            WHERE phone IS NOT NULL AND phone != '' 
            GROUP BY phone 
            HAVING count > 1
        `);

        for (const group of duplicatePhones) {
            const phone = group.phone;
            // Get all IDs for this phone, ordered by created_at (Oldest first)
            const [rows] = await connection.query(
                `SELECT id, name FROM schools WHERE phone = ? ORDER BY created_at ASC`,
                [phone]
            );

            const original = rows[0];
            const duplicates = rows.slice(1); // All except the first one

            for (const dup of duplicates) {
                console.log(`   Merging School ID ${dup.id} (${dup.name}) -> Into ID ${original.id} (${original.name}) [Same Phone]`);
                await mergeAndDelete(connection, original.id, dup.id);
            }
        }

        // ---------------------------------------------------------
        // 2. CLEANUP BY EMAIL
        // ---------------------------------------------------------
        console.log('🔍 Checking for duplicate Emails...');
        const [duplicateEmails] = await connection.query(`
            SELECT email, COUNT(*) as count 
            FROM schools 
            WHERE email IS NOT NULL AND email != '' 
            GROUP BY email 
            HAVING count > 1
        `);

        for (const group of duplicateEmails) {
            const email = group.email;
            const [rows] = await connection.query(
                `SELECT id, name FROM schools WHERE email = ? ORDER BY created_at ASC`,
                [email]
            );

            const original = rows[0];
            const duplicates = rows.slice(1);

            for (const dup of duplicates) {
                console.log(`   Merging School ID ${dup.id} (${dup.name}) -> Into ID ${original.id} (${original.name}) [Same Email]`);
                await mergeAndDelete(connection, original.id, dup.id);
            }
        }

        // ---------------------------------------------------------
        // 3. CLEANUP BY NAME + DISTRICT
        // ---------------------------------------------------------
        console.log('🔍 Checking for duplicate Name + District...');
        const [duplicateNameDist] = await connection.query(`
            SELECT name, district, COUNT(*) as count 
            FROM schools 
            GROUP BY name, district 
            HAVING count > 1
        `);

        for (const group of duplicateNameDist) {
            const { name, district } = group;
            const [rows] = await connection.query(
                `SELECT id, name FROM schools WHERE name = ? AND district = ? ORDER BY created_at ASC`,
                [name, district]
            );

            const original = rows[0];
            const duplicates = rows.slice(1);

            for (const dup of duplicates) {
                console.log(`   Merging School ID ${dup.id} (${dup.name}) -> Into ID ${original.id} (${original.name}) [Same Name+Dist]`);
                await mergeAndDelete(connection, original.id, dup.id);
            }
        }

        console.log('✅ Duplicate cleanup complete.');

        // ---------------------------------------------------------
        // 4. APPLY UNIQUE CONSTRAINTS
        // ---------------------------------------------------------
        console.log('🔒 Applying DB Constraints...');

        // Drop existing index if it matches the old schema
        try {
            await connection.query(`DROP INDEX unique_school ON schools`);
            console.log('   - Dropped old unique_school index');
        } catch (e) {
            // Index might not exist or have different name, ignore
        }

        // Apply new constraints
        try {
            await connection.query(`CREATE UNIQUE INDEX idx_unique_name_district ON schools (name, district)`);
            console.log('   - Added UNIQUE constraint on (name, district)');
        } catch (e) {
            if (e.code === 'ER_DUP_ENTRY') console.error('   ❌ Failed (name, district): Duplicates still exist!');
            else console.log('   - Index (name, district) might already exist');
        }

        try {
            await connection.query(`CREATE UNIQUE INDEX idx_unique_email ON schools (email)`);
            console.log('   - Added UNIQUE constraint on (email)');
        } catch (e) {
            if (e.code === 'ER_DUP_ENTRY') console.error('   ❌ Failed (email): Duplicates still exist!');
            else console.log('   - Index (email) might already exist');
        }

        try {
            await connection.query(`CREATE UNIQUE INDEX idx_unique_phone ON schools (phone)`);
            console.log('   - Added UNIQUE constraint on (phone)');
        } catch (e) {
            if (e.code === 'ER_DUP_ENTRY') console.error('   ❌ Failed (phone): Duplicates still exist!');
            else console.log('   - Index (phone) might already exist');
        }

        console.log('🎉 Optimization Complete!');

    } catch (err) {
        console.error('❌ Error during cleanup:', err);
    } finally {
        if (connection) await connection.end();
    }
}

async function mergeAndDelete(conn, keepId, deleteId) {
    if (keepId === deleteId) return;

    try {
        // 1. Move Followups
        await conn.query(`UPDATE followups SET school_id = ? WHERE school_id = ?`, [keepId, deleteId]);

        // 2. Move Tasks
        await conn.query(`UPDATE tasks SET school_id = ? WHERE school_id = ?`, [keepId, deleteId]);

        // 3. Delete the duplicate school
        await conn.query(`DELETE FROM schools WHERE id = ?`, [deleteId]);

    } catch (err) {
        console.error(`   ⚠️ Error merging ${deleteId} into ${keepId}:`, err.message);
    }
}

cleanupDuplicates();
