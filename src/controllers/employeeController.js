const Employee = require('../models/employeeModel');
const AppError = require('../utils/AppError');

exports.getEmployees = async (req, res, next) => {
    try {
        const employees = await Employee.getAll();
        res.status(200).json({
            status: 'success',
            data: { employees }
        });
    } catch (err) {
        next(err);
    }
};

const nodemailer = require('nodemailer');

exports.createEmployee = async (req, res, next) => {
    try {
        const { name, email, password, position, role, username, mobile, employee_code } = req.body;

        if (!name || !email || !password || !username || !mobile || !role) {
            return next(new AppError('Name, email, password, username, mobile, and role are required', 400));
        }

        const id = await Employee.create({ name, email, password, position, role, username, mobile, employee_code });
        const employee = await Employee.findById(id);

        // Send email via nodemailer
        try {
            const transporter = nodemailer.createTransport({
                host: "smtp.ethereal.email",
                port: 587,
                secure: false, // true for 465, false for other ports
                auth: {
                    user: "test@ethereal.email", // replace with real credentials in production
                    pass: "testpassword",
                },
            });
            await transporter.sendMail({
                from: '"Admin" <admin@example.com>',
                to: email,
                subject: `Welcome to the Platform - Your ${role} Account`,
                text: `Hello ${name},\n\nYour account has been created.\n\nUsername: ${username}\nPassword: ${password}\n\nPlease login at: https://yourdomain.com/login\n\nThanks,\nAdmin`,
            });
            console.log(`Sent login credentials to ${email}`);
        } catch (mailErr) {
            console.error("Failed to send email:", mailErr);
        }

        res.status(201).json({
            status: 'success',
            message: 'Employee created and login credentials sent',
            data: { employee }
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return next(new AppError('Email, username, or mobile already exists. They must be unique.', 400));
        }
        next(err);
    }
};

exports.updateEmployee = async (req, res, next) => {
    try {
        const { id } = req.params;
        const data = req.body;

        await Employee.update(id, data);
        const employee = await Employee.findById(id);

        res.status(200).json({
            status: 'success',
            data: { employee }
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return next(new AppError('Email already exists', 400));
        }
        next(err);
    }
};

exports.deleteEmployee = async (req, res, next) => {
    try {
        const { id } = req.params;
        const activeCount = await Employee.getActiveProjectCount(id);

        if (activeCount > 0) {
            return res.status(400).json({
                status: 'fail',
                message: 'This employee has active projects. Please reassign all active projects before marking the employee as resigned.',
                requiresReassignment: true
            });
        }

        await Employee.updateStatus(id, 'RESIGNED');

        res.status(200).json({
            status: 'success',
            message: 'Employee marked as resigned successfully'
        });
    } catch (err) {
        next(err);
    }
};

exports.reassignAndResignEmployee = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { newEmployeeId } = req.body;

        if (!newEmployeeId) {
            return next(new AppError('Please select a new employee to reassign projects to.', 400));
        }

        const adminId = req.user.id;

        await Employee.reassignProjectsAndTasks(id, newEmployeeId, adminId);
        await Employee.updateStatus(id, 'RESIGNED');

        res.status(200).json({
            status: 'success',
            message: 'Projects reassigned and employee marked as resigned successfully'
        });
    } catch (err) {
        next(err);
    }
};
