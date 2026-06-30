const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const Employee = require('../models/employeeModel');
const config = require('../config/env');

/**
 * Middleware to allow either Admin (existing Users) or Employees
 * to access a route. Sets req.user OR req.employee.
 */
exports.protectAny = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({ message: 'Not authorized, no token' });
        }

        // Verify token
        const decoded = jwt.verify(token, config.JWT_SECRET || 'secret');

        // Check type (Employee tokens have type: 'EMPLOYEE')
        if (decoded.type === 'EMPLOYEE') {
            const employee = await Employee.findById(decoded.id);
            if (!employee) {
                return res.status(401).json({ message: 'Employee user no longer exists' });
            }
            req.employee = employee;
        } else {
            // Treat as Admin/Staff
            const user = await User.findById(decoded.id);
            if (!user) {
                return res.status(401).json({ message: 'User no longer exists' });
            }
            req.user = user;
        }

        next();
    } catch (error) {
        console.error('Universal auth error:', error.message);
        res.status(401).json({ message: 'Not authorized, token failed' });
    }
};
