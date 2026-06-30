const express = require('express');
const cors = require('cors');
const helmet = require('helmet'); // Security headers
const morgan = require('morgan'); // Logging
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();

// 1. Global Middleware
// Set security HTTP headers
// Allow profile/upload images to be loaded by frontend running on a different origin/port.
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Enable CORS
const config = require('./config/env');
const allowedOrigins = [
    config.CLIENT_URL, 
    'https://todo.xtown.in', 
    'http://todo.xtown.in',
    'http://localhost:3000', 
    'http://localhost:3001',
    'http://192.168.1.51:3000',
    'http://192.168.1.51:3008'
];

app.use(cors({
    origin: function (origin, callback) {
        // allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
            callback(null, true);
        } else {
            console.error('CORS Error: Origin not allowed:', origin);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
}));

// Development logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 2. Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/schools', require('./routes/schoolRoutes'));
app.use('/api/premium-schools', require('./routes/premiumSchoolRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/dashboard-summary', require('./routes/dashboardRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/tasks', require('./routes/taskRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/employee/auth', require('./routes/employeeAuthRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/followups', require('./routes/followupRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/audit-logs', require('./routes/auditLogRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/recently-deleted', require('./routes/deletedRecordsRoutes'));
app.use('/api/testing', require('./modules/testing/testing.routes'));

// 2.1 Isolated Module Loading - School Enquiries
try {
    app.use('/api/school-enquiries', require('./routes/enquiryRoutes'));
} catch (err) {
    console.error('CRITICAL: Failed to load School Enquiries module. Isolation active.', err);
}

app.get('/', (req, res) => {
    res.status(200).json({ message: 'School Follow-up API is running', timestamp: new Date() });
});

app.get('/favicon.ico', (req, res) => res.status(204).end());

// 3. Handle Undefined Routes
app.all('*', (req, res, next) => {
    next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// 4. Global Error Handler
app.use(errorHandler);

module.exports = app;
