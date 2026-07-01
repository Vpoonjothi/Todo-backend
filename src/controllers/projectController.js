const Project = require('../models/projectModel');
const Employee = require('../models/employeeModel');
const AppError = require('../utils/AppError');
const path = require('path');
const NotificationController = require('./notificationController'); // Need to create this later

exports.createProject = async (req, res, next) => {
    try {
        const { title, description, employee_id, tester_id, due_date, priority } = req.body;

        if (req.employee) {
            return next(new AppError('Only admins can create projects', 403));
        }

        if (!title || !employee_id || !tester_id) {
            return next(new AppError('Please provide title, employee_id, and tester_id', 400));
        }

        const projectId = await Project.create(req.body);

        // Add history/timeline
        await Project.logHistory(projectId, 'ASSIGNED', `Project Assigned to Developer and Tester`, null, 'ADMIN');

        // Notify Developer and Tester
        const Notification = require('../models/notificationModel');
        if (tester_id) await Notification.create({ user_id: tester_id, user_type: 'EMPLOYEE', title: 'Project Assigned', message: `You have been assigned as Tester for Project #${projectId}`, project_id: projectId });
        if (employee_id) await Notification.create({ user_id: employee_id, user_type: 'EMPLOYEE', title: 'Project Assigned', message: `You have been assigned as Developer for Project #${projectId}`, project_id: projectId });

        res.status(201).json({
            status: 'success',
            data: { id: projectId }
        });
    } catch (err) {
        next(err);
    }
};

exports.getAllProjects = async (req, res, next) => {
    try {
        let filter = { ...req.query };
        
        // If employee login, only show their assigned projects
        if (req.employee) {
            filter.employee_id = req.employee.id;
        }

        const projects = await Project.getAll(filter);

        res.status(200).json({
            status: 'success',
            results: projects.length,
            data: { projects }
        });
    } catch (err) {
        next(err);
    }
};

exports.getProjectById = async (req, res, next) => {
    try {
        const project = await Project.findById(req.params.id);

        if (!project) {
            return next(new AppError('Project not found', 404));
        }

        if (req.employee && project.employee_id !== req.employee.id && project.tester_id !== req.employee.id) {
            return next(new AppError('You do not have permission to view this project', 403));
        }

        res.status(200).json({
            status: 'success',
            data: { project }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateProject = async (req, res, next) => {
    try {
        if (req.employee) {
            return next(new AppError('Only admins can update full project details', 403));
        }

        const project = await Project.findById(req.params.id);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot update a completed project. It is in Read Only Mode.', 403));
        }

        await Project.update(req.params.id, req.body);
        res.status(200).json({
            status: 'success',
            message: 'Project updated successfully'
        });
    } catch (err) {
        next(err);
    }
};

exports.updateProjectStatus = async (req, res, next) => {
    try {
        const { status, comment, fileUrl } = req.body;

        if (!status) {
            return next(new AppError('Please provide status', 400));
        }

        const project = await Project.findById(req.params.id);
        if (!project) {
            return next(new AppError('Project not found', 404));
        }

        let role = req.employee ? req.employee.role : (req.user ? req.user.role : 'ADMIN');
        if (role === 'EMPLOYEE' && req.employee.position) {
            role = req.employee.position;
        }

        if (role === 'DEVELOPER' && req.employee && project.employee_id !== req.employee.id) {
            return next(new AppError('You are not assigned to this project as Developer', 403));
        }
        if (role === 'TESTER' && req.employee && project.tester_id !== req.employee.id) {
            return next(new AppError('You are not assigned to this project as Tester', 403));
        }

        const currentStatus = project.status;

        // Prevent modification if already COMPLETED
        if (currentStatus === 'COMPLETED') {
            return next(new AppError('Project is completed and in Read Only Mode. Status cannot be changed.', 403));
        }

        // Lifecycle enforcement
        let isValid = false;

        if (role === 'ADMIN') {
            isValid = true; // Admin can do anything
        } else if (role === 'DEVELOPER') {
            if (currentStatus === 'ASSIGNED' && status === 'DEVELOPER_ACCEPTED') isValid = true;
            else if (currentStatus === 'DEVELOPER_ACCEPTED' && status === 'DEVELOPMENT_STARTED') isValid = true;
            else if (currentStatus === 'DEVELOPMENT_STARTED' && status === 'DEVELOPMENT_COMPLETED') isValid = true;
            else if (currentStatus === 'DEVELOPMENT_COMPLETED' && status === 'READY_FOR_TESTING') isValid = true;
            else if (currentStatus === 'BUG_REPORTED' && status === 'BUG_FIXED') isValid = true;
            else if (currentStatus === 'BUG_FIXED' && status === 'READY_FOR_RETESTING') isValid = true;
        } else if (role === 'TESTER') {
            if (currentStatus === 'READY_FOR_TESTING' && (status === 'TESTING_PENDING' || status === 'TESTING_STARTED')) isValid = true;
            else if (currentStatus === 'TESTING_PENDING' && status === 'TESTING_STARTED') isValid = true;
            else if (currentStatus === 'TESTING_STARTED' && (status === 'BUG_REPORTED' || status === 'APPROVED' || status === 'TESTING_PENDING')) isValid = true;
            else if (currentStatus === 'READY_FOR_RETESTING' && status === 'RETESTING') isValid = true;
            else if (currentStatus === 'RETESTING' && (status === 'BUG_REPORTED' || status === 'APPROVED' || status === 'TESTING_PENDING')) isValid = true;
        }

        if (!isValid) {
            return next(new AppError(`Invalid transition from ${currentStatus} to ${status} for role ${role}`, 403));
        }

        if (status === 'APPROVED' || status === 'COMPLETED') {
            const Bug = require('../models/bugModel');
            const stats = await Bug.getStatsForProject(req.params.id);
            if (stats && (stats.total - (stats.closed + stats.verified) > 0)) {
                return next(new AppError('Cannot complete testing. All bugs must be VERIFIED or CLOSED.', 400));
            }
        }

        await Project.updateStatus(req.params.id, {
            status,
            comment,
            file: fileUrl, // using fileUrl from body
            is_employee: !!req.employee
        });

        // Notifications
        const Notification = require('../models/notificationModel');
        if (status === 'DEVELOPMENT_STARTED') {
            await Notification.notifyAllAdmins('Development Started', `Project #${req.params.id} development has started.`, req.params.id);
        } else if (status === 'DEVELOPMENT_COMPLETED' || status === 'READY_FOR_TESTING') {
            await Notification.notifyAllAdmins('Deployment Completed', `Project #${req.params.id} is ready for testing.`, req.params.id);
            if (project.tester_id) {
                await Notification.create({ user_id: project.tester_id, user_type: 'EMPLOYEE', title: 'Build Ready', message: `New build is ready for testing.`, project_id: req.params.id });
            }
        } else if (status === 'TESTING_STARTED') {
            await Notification.notifyAllAdmins('Testing Started', `Testing has started for Project #${req.params.id}.`, req.params.id);
            if (project.employee_id) {
                await Notification.create({ user_id: project.employee_id, user_type: 'EMPLOYEE', title: 'Testing Started', message: `Testing has started for your project.`, project_id: req.params.id });
            }
        } else if (status === 'TESTING_PENDING') {
            await Notification.notifyAllAdmins('Testing Pending', `Testing is pending for Project #${req.params.id}.`, req.params.id);
            if (project.employee_id) {
                await Notification.create({ user_id: project.employee_id, user_type: 'EMPLOYEE', title: 'Testing Pending', message: `Testing has been paused for your project.`, project_id: req.params.id });
            }
        } else if (status === 'COMPLETED' || status === 'APPROVED') {
            await Notification.notifyAllAdmins('Project Completed', `Project #${req.params.id} has been completed.`, req.params.id);
            if (project.employee_id) {
                await Notification.create({ user_id: project.employee_id, user_type: 'EMPLOYEE', title: 'Testing Completed', message: `Testing is fully completed for your project.`, project_id: req.params.id });
            }
        }

        res.status(200).json({
            status: 'success',
            message: `Project status updated to ${status}`
        });
    } catch (err) {
        next(err);
    }
};

exports.getProjectHistory = async (req, res, next) => {
    try {
        const history = await Project.getHistory(req.params.id);
        res.status(200).json({
            status: 'success',
            data: { history }
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteProject = async (req, res, next) => {
    try {
        if (req.employee) {
            return next(new AppError('Only admins can delete projects', 403));
        }

        const project = await Project.findById(req.params.id);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot delete a completed project. It is preserved for audit purposes.', 403));
        }
        
        const deleted = await Project.delete(req.params.id);

        if (!deleted) {
            return next(new AppError('Project not found', 404));
        }

        res.status(204).json({
            status: 'success',
            data: null
        });
    } catch (err) {
        next(err);
    }
};
