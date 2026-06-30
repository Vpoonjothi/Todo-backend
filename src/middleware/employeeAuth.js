const jwt = require('jsonwebtoken');
const Employee = require('../models/employeeModel');

const protectEmployee = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({ message: 'Not authorized, no token' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');

        if (decoded.type !== 'EMPLOYEE') {
            return res.status(403).json({ message: 'Forbidden: Employee access only' });
        }

        // Check if employee still exists
        const employee = await Employee.findById(decoded.id);
        if (!employee) {
            return res.status(401).json({ message: 'Not authorized, employee not found' });
        }

        // Attach employee to request
        req.employee = employee;
        next();
    } catch (error) {
        console.error('Employee auth middleware error:', error);
        res.status(401).json({ message: 'Not authorized, token failed' });
    }
};

module.exports = { protectEmployee };
