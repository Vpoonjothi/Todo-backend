const jwt = require('jsonwebtoken');
const Employee = require('../models/employeeModel');

const loginEmployee = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const employee = await Employee.findByEmail(email);
        if (!employee) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await Employee.comparePassword(password, employee.password_hash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Generate JWT
        const token = jwt.sign(
            { id: employee.id, type: 'EMPLOYEE' },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: '24h' }
        );

        // Remove password hash from response
        delete employee.password_hash;

        res.json({
            status: 'success',
            data: {
                employee,
                token
            }
        });
    } catch (error) {
        console.error('Employee login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports = {
    loginEmployee
};
