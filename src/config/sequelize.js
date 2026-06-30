const { Sequelize } = require('sequelize');
const config = require('./env');

const sequelize = new Sequelize(config.DB.NAME, config.DB.USER, config.DB.PASS, {
    host: config.DB.HOST,
    port: config.DB.PORT,
    dialect: 'mysql',
    logging: false, // Set to console.log to see SQL queries
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    }
});

// Test the connection
sequelize.authenticate()
    .then(() => console.log('Sequelize connection established.'))
    .catch(err => console.error('Unable to connect via Sequelize:', err));

module.exports = sequelize;
