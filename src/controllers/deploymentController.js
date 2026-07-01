const Deployment = require('../models/deploymentModel');
const Project = require('../models/projectModel');
const Notification = require('../models/notificationModel');
const AppError = require('../utils/AppError');

exports.getDeployments = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const deployments = await Deployment.getAllByProject(projectId);
        
        res.status(200).json({
            status: 'success',
            data: { deployments }
        });
    } catch (err) {
        next(err);
    }
};

exports.createDeployment = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const project = await Project.findById(projectId);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot upload deployments for a completed project. It is in Read Only Mode.', 403));
        }

        let { 
            build_version, build_number, release_notes, status, deployment_time,
            deployment_url, admin_url, username, password, otp_pin, environment, known_issues, additional_instructions,
            role_to_test, modules_included, testing_type, browser_recommendation,
            is_draft
        } = req.body;
        build_version = build_version || 'Latest';
        build_number = build_number || '1';
        
        const uploaderId = req.employee ? req.employee.id : req.user.id;
        const uploaderRole = req.employee ? req.employee.role : 'ADMIN';

        if (req.files && req.files.length > 0) {
            const documentUrls = req.files.map(f => `/uploads/bugs/${f.filename}`).join(', ');
            additional_instructions = additional_instructions 
                ? additional_instructions + `\n\nAttachments: ${documentUrls}`
                : `Attachments: ${documentUrls}`;
        }

        const id = await Deployment.create({
            project_id: projectId,
            build_version,
            build_number,
            uploaded_by: uploaderId,
            release_notes,
            status: is_draft === 'true' || is_draft === true ? 'DRAFT' : (status || 'UPLOADED'),
            deployment_time,
            deployment_url, admin_url, username, password, otp_pin, environment, known_issues, additional_instructions,
            role_to_test, modules_included, testing_type, browser_recommendation
        });

        if (is_draft) {
            await Project.logTimeline(projectId, 'DEPLOYMENT_UPLOADED', `Deployment ${build_version} saved as draft.`, uploaderId, uploaderRole);
        } else {
            // Update Project Status to READY_FOR_TESTING
            await Project.updateStatus(projectId, { status: 'READY_FOR_TESTING' });
            await Project.logTimeline(projectId, 'DEPLOYMENT_UPLOADED', `Deployment ${build_version} (Build ${build_number}) uploaded. Project ready for testing.`, uploaderId, uploaderRole);

            // Notify Admin and Tester
            const project = await Project.findById(projectId);
            if (project) {
                if (project.tester_id) {
                    await Notification.create({
                        user_id: project.tester_id,
                        user_type: 'EMPLOYEE',
                        title: 'New Deployment Ready',
                        message: `New build ${build_version} deployed for Project #${projectId}. Testing can begin.`,
                        project_id: projectId
                    });
                }
                await Notification.notifyAllAdmins('Deployment Completed', `Deployment ${build_version} for Project #${projectId} handed over to Testing.`, projectId);
            }
        }

        res.status(201).json({
            status: 'success',
            data: { id }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateDeploymentStatus = async (req, res, next) => {
    try {
        const { id, projectId } = req.params;

        const project = await Project.findById(projectId);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot update deployments in a completed project. It is in Read Only Mode.', 403));
        }

        const { status } = req.body;
        const updaterId = req.employee ? req.employee.id : req.user.id;
        const updaterRole = req.employee ? req.employee.role : 'ADMIN';

        await Deployment.updateStatus(id, status);
        await Project.logTimeline(projectId, 'DEPLOYMENT_UPDATED', `Deployment #${id} status changed to ${status}`, updaterId, updaterRole);

        res.status(200).json({
            status: 'success'
        });
    } catch (err) {
        next(err);
    }
};
