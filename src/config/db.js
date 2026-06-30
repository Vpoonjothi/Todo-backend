const mysql = require('mysql2');
const config = require('./env');

const pool = mysql.createPool({
    host: config.DB.HOST,
    user: config.DB.USER,
    password: config.DB.PASS,
    database: config.DB.NAME,
    port: config.DB.PORT,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Promisify for async/await usage
const promisePool = pool.promise();

// Test connection
pool.getConnection((err, connection) => {
    if (err) {
        console.error('Database connection failed:', err.code, err.message);
    } else {
        console.log(`Successfully connected to MySQL Database: ${config.DB.NAME}`);
        connection.release();
    }
});

module.exports = promisePool;
