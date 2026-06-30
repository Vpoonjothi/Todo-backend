const db = require('../src/config/db');

async function migrate() {
    const connection = await db.getConnection();
    try {
        console.log('Starting migration to add unique constraints to schools table...');
        
        // 1. Clean up empty strings to NULL to avoid unique constraint violations
        console.log('Cleaning up empty mobiles and emails...');
        await connection.execute(`UPDATE schools SET mobile = NULL WHERE mobile = ''`);
        await connection.execute(`UPDATE schools SET email = NULL WHERE email = ''`);
        await connection.execute(`UPDATE schools SET landline = NULL WHERE landline = ''`);
        
        // 2. Add Unique constraint for (name, district)
        console.log('Adding unique constraint for (name, district)...');
        try {
            await connection.execute(`ALTER TABLE schools ADD CONSTRAINT unique_school_name_district UNIQUE (name, district)`);
            console.log('Successfully added unique constraint on (name, district).');
        } catch (err) {
            if (err.code === 'ER_DUP_KEYNAME') {
                console.log('Constraint unique_school_name_district already exists.');
            } else if (err.code === 'ER_DUP_ENTRY') {
                console.warn('WARNING: Could not add unique constraint for (name, district) due to existing duplicate entries.');
            } else {
                throw err;
            }
        }

        // 3. Add Unique constraint for mobile
        console.log('Adding unique constraint for mobile...');
        try {
            await connection.execute(`ALTER TABLE schools ADD CONSTRAINT unique_school_mobile UNIQUE (mobile)`);
            console.log('Successfully added unique constraint on mobile.');
        } catch (err) {
            if (err.code === 'ER_DUP_KEYNAME') {
                console.log('Constraint unique_school_mobile already exists.');
            } else if (err.code === 'ER_DUP_ENTRY') {
                console.warn('WARNING: Could not add unique constraint for mobile due to existing duplicate entries.');
            } else {
                throw err;
            }
        }

        // 4. Add Unique constraint for email
        console.log('Adding unique constraint for email...');
        try {
            await connection.execute(`ALTER TABLE schools ADD CONSTRAINT unique_school_email UNIQUE (email)`);
            console.log('Successfully added unique constraint on email.');
        } catch (err) {
            if (err.code === 'ER_DUP_KEYNAME') {
                console.log('Constraint unique_school_email already exists.');
            } else if (err.code === 'ER_DUP_ENTRY') {
                console.warn('WARNING: Could not add unique constraint for email due to existing duplicate entries.');
            } else {
                throw err;
            }
        }

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    } finally {
        connection.release();
        process.exit(0);
    }
}

migrate();
