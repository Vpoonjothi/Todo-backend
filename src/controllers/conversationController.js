const Conversation = require('../models/conversationModel');
const Project = require('../models/projectModel');
const AppError = require('../utils/AppError');

exports.getConversations = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const project = await Project.findById(projectId);
        if (!project) return next(new AppError('Project not found', 404));

        // Check lock logic
        const unlockedStatuses = ['TESTING_STARTED', 'BUG_REPORTED', 'BUG_FIXED', 'READY_FOR_RETESTING', 'RETESTING', 'APPROVED', 'COMPLETED'];
        if (!unlockedStatuses.includes(project.status) && project.status !== 'TESTING_PENDING') {
            return next(new AppError('Conversation is locked until testing starts', 403));
        }

        const role = req.employee ? req.employee.role : 'ADMIN';
        if (role === 'DEVELOPER' && project.employee_id !== req.employee.id) {
            return next(new AppError('Unauthorized access', 403));
        }
        if (role === 'TESTER' && project.tester_id !== req.employee.id) {
            return next(new AppError('Unauthorized access', 403));
        }

        const conversations = await Conversation.getByProjectId(projectId);
        
        res.status(200).json({
            status: 'success',
            data: { conversations }
        });
    } catch (err) {
        next(err);
    }
};

exports.sendMessage = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const { message, attachment_url } = req.body;

        const project = await Project.findById(projectId);
        if (!project) return next(new AppError('Project not found', 404));

        const unlockedStatuses = ['TESTING_STARTED', 'BUG_REPORTED', 'BUG_FIXED', 'READY_FOR_RETESTING', 'RETESTING'];
        if (!unlockedStatuses.includes(project.status)) {
            return next(new AppError('Conversation is locked or project is closed', 403));
        }

        const role = req.employee ? req.employee.role : 'ADMIN';
        const sender_id = req.employee ? req.employee.id : req.user.id;

        if (role === 'DEVELOPER' && project.employee_id !== req.employee.id) {
            return next(new AppError('Unauthorized access', 403));
        }
        if (role === 'TESTER' && project.tester_id !== req.employee.id) {
            return next(new AppError('Unauthorized access', 403));
        }

        const id = await Conversation.create({
            project_id: projectId,
            user_id: sender_id,
            user_role: role,
            message: message || ''
        });

        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const fileUrl = `/uploads/bugs/${file.filename}`;
                await Conversation.addAttachment(id, fileUrl, file.originalname, file.mimetype);
            }
        }

        res.status(201).json({
            status: 'success',
            message: 'Message sent',
            data: { id }
        });
    } catch (err) {
        next(err);
    }
};
