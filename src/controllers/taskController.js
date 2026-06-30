const Task = require('../models/taskModel');
const AppError = require('../utils/AppError');

exports.getTasks = async (req, res, next) => {
    try {
        const filters = {};
        if (req.user.role !== 'ADMIN') {
            filters.assigned_user_id = req.user.id;
        }

        const tasks = await Task.getAll(filters);
        res.status(200).json({
            status: 'success',
            data: { tasks }
        });
    } catch (err) {
        next(err);
    }
};

exports.createTask = async (req, res, next) => {
    try {
        let { title, description, school_id, assigned_user_id, employee_id, due_date, priority } = req.body;

        if (!title) {
            return next(new AppError('Task title is required', 400));
        }

        // RBAC: If not ADMIN, can only assign to self
        if (req.user.role !== 'ADMIN') {
            assigned_user_id = req.user.id;
        }

        const id = await Task.create({
            title,
            description,
            school_id,
            assigned_user_id,
            employee_id,
            due_date,
            priority,
            created_by: req.user.id
        });
        const task = await Task.findById(id);

        res.status(201).json({
            status: 'success',
            data: { task }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateTask = async (req, res, next) => {
    try {
        const { id } = req.params;
        const task = await Task.findById(id);

        if (!task) {
            return next(new AppError('Task not found', 404));
        }

        // Only admin can edit details, or assigned user can update status
        if (req.user.role !== 'ADMIN' && task.assigned_user_id !== req.user.id) {
            return next(new AppError('You do not have permission to update this task', 403));
        }

        const data = req.body;
        // If not admin, can ONLY update status
        if (req.user.role !== 'ADMIN') {
            const allowed = ['status'];
            Object.keys(data).forEach(key => {
                if (!allowed.includes(key)) delete data[key];
            });
        }

        await Task.update(id, data);
        const updatedTask = await Task.findById(id);

        res.status(200).json({
            status: 'success',
            data: { task: updatedTask }
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteTask = async (req, res, next) => {
    try {
        const { id } = req.params;
        await Task.delete(id);

        res.status(204).json({
            status: 'success',
            data: null
        });
    } catch (err) {
        next(err);
    }
};
