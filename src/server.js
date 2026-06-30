const config = require('./config/env');
const app = require('./app');

// Handle Uncaught Exceptions (Synchronous)
process.on('uncaughtException', err => {
    console.log('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
});

const port = config.PORT || 3008;

const server = app.listen(port, () => {
    console.log(`App running on port ${port} in ${config.NODE_ENV} mode...`);
});

// Handle Unhandled Rejections (Asynchronous)
process.on('unhandledRejection', err => {
    console.log('UNHANDLED REJECTION! 💥 Shutting down...');
    console.log(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});
