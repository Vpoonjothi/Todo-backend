const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const Employee = require('../models/employeeModel');
const AppError = require('../utils/AppError');
const config = require('../config/env');

const signToken = (id, type) => {
    const payload = { id };
    if (type) payload.type = type;
    
    return jwt.sign(payload, config.JWT_SECRET, {
        expiresIn: config.JWT_EXPIRES_IN
    });
};

const createSendToken = (user, statusCode, res, type) => {
    const token = signToken(user.id, type);

    // Remove sensitive data from output
    user.password_hash = undefined;

    res.status(statusCode).json({
        status: 'success',
        token,
        data: {
            user
        }
    });
};

exports.register = async (req, res, next) => {
    try {
        const { full_name, email, password, role } = req.body;

        // Basic validation
        if (!email || !password || !full_name) {
            return next(new AppError('Please provide full name, email and password', 400));
        }

        // Check if user exists
        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return next(new AppError('Email already registered', 400));
        }

        const newUserId = await User.create({ full_name, email, password, role });
        const newUser = await User.findById(newUserId);

        createSendToken(newUser, 201, res);
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // 1. Check if email and password exist
        if (!email || !password) {
            return next(new AppError('Please provide email and password', 400));
        }

        // 2. Check if user exists in ADMIN/STAFF table
        let user = await User.findByEmail(email);
        let userType = null;

        if (user) {
            // Verify password for Admin/Staff
            if (!(await User.comparePassword(password, user.password_hash))) {
                return next(new AppError('Incorrect email or password', 401));
            }
            
            // Check if user is active
            if (user.status !== 'ACTIVE') {
                return next(new AppError('Your account is deactivated. Please contact admin.', 403));
            }
        } else {
            // 3. Try finding in EMPLOYEES table if not found in Users
            const employee = await Employee.findByEmail(email);
            if (employee) {
                // Verify password for Employee
                if (!(await Employee.comparePassword(password, employee.password_hash))) {
                    return next(new AppError('Incorrect email or password', 401));
                }
                
                // Map employee to standardized user object for frontend
                user = {
                    id: employee.id,
                    full_name: employee.name,
                    email: employee.email,
                    role: employee.role,
                    position: employee.position,
                    status: 'ACTIVE'
                };
                userType = 'EMPLOYEE';
            }
        }

        // 4. Final check if any user/employee was found and verified
        if (!user) {
            return next(new AppError('Incorrect email or password', 401));
        }

        // 5. If everything ok, send token to client
        createSendToken(user, 200, res, userType);
    } catch (err) {
        next(err);
    }
};
