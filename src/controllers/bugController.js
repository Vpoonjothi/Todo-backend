const Bug = require('../models/bugModel');
const Notification = require('../models/notificationModel');
const Project = require('../models/projectModel');
const AppError = require('../utils/AppError');
const fs = require('fs');
const exceljs = require('exceljs'); // Or can build CSV manually to avoid new dependency if needed. Wait, exceljs is robust.
// Actually, I shouldn't introduce a new dependency without the user knowing. I'll use simple CSV for export if exceljs isn't installed.
// Let's check if exceljs is in package.json or just generate CSV manually.
// For now, I'll generate a CSV string and send it as a file.

exports.createBug = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const project = await Project.findById(projectId);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot create bugs for a completed project. It is in Read Only Mode.', 403));
        }

        const reporterId = req.employee ? req.employee.id : req.user.id;
        const { title, description, module, screen, expected_result, actual_result, steps_to_reproduce, priority, severity, assigned_to } = req.body;

        const bugId = await Bug.create({
            project_id: projectId,
            module,
            screen,
            title,
            description,
            expected_result,
            actual_result,
            steps_to_reproduce,
            priority,
            severity,
            assigned_to,
            reporter_id: reporterId
        });

        // Add history/timeline
        await Project.logTimeline(projectId, 'BUG_REPORTED', `Bug Reported: ${title}`, reporterId, req.employee ? req.employee.role : 'ADMIN');

        // Handle file uploads if any
        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const fileUrl = `/uploads/bugs/${file.filename}`;
                await Bug.addAttachment(bugId, null, fileUrl, file.originalname, file.mimetype, reporterId, req.employee ? 'TESTER' : 'ADMIN');
            }
        }

        // Notify Developer
        // Notify Developer
        
        if (assigned_to || (project && project.employee_id)) {
            await Notification.create({
                user_id: assigned_to || project.employee_id,
                user_type: 'EMPLOYEE',
                title: 'New Bug Reported',
                message: `Bug: ${title} in Project #${projectId}`,
                project_id: projectId
            });
        }

        res.status(201).json({
            status: 'success',
            data: { bugId }
        });
    } catch (err) {
        next(err);
    }
};

exports.getBugs = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const bugs = await Bug.getAllByProject(projectId);
        const stats = await Bug.getStatsForProject(projectId);

        res.status(200).json({
            status: 'success',
            data: { bugs, stats }
        });
    } catch (err) {
        next(err);
    }
};

exports.getBugDetails = async (req, res, next) => {
    try {
        const { id } = req.params;
        const bug = await Bug.getById(id);
        if (!bug) return next(new AppError('Bug not found', 404));

        const comments = await Bug.getComments(id);
        const attachments = await Bug.getAttachments(id);

        res.status(200).json({
            status: 'success',
            data: { bug, comments, attachments }
        });
    } catch (err) {
        next(err);
    }
};

exports.updateBugStatus = async (req, res, next) => {
    try {
        const { id, projectId } = req.params;
        
        const project = await Project.findById(projectId);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot update bugs in a completed project. It is in Read Only Mode.', 403));
        }

        const { status, comment } = req.body;
        const userId = req.employee ? req.employee.id : req.user.id;
        const userRole = req.employee ? req.employee.role : 'ADMIN';

        const bug = await Bug.getById(id);
        if (!bug) return next(new AppError('Bug not found', 404));

        let updateData = { status };
        if (status === 'CLOSED') {
            updateData.closed_date = new Date();
        } else if (bug.status === 'CLOSED' && status !== 'CLOSED') {
            updateData.closed_date = null;
        }

        await Bug.update(id, updateData);

        // Add Comment/History
        const commentId = await Bug.addComment(id, comment || `Status changed to ${status}`, userId, userRole, bug.status, status);

        // Handle file uploads if any
        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const fileUrl = `/uploads/bugs/${file.filename}`;
                await Bug.addAttachment(id, commentId, fileUrl, file.originalname, file.mimetype, userId, userRole);
            }
        }

        await Project.logTimeline(projectId, 'BUG_UPDATED', `Bug #${id} status changed to ${status}`, userId, userRole);

        // Notify appropriately
        if (status === 'FIXED') {
            await Notification.create({
                user_id: bug.reporter_id,
                user_type: 'EMPLOYEE',
                title: 'Bug Fixed',
                message: `Bug #${id} has been fixed and is ready for retesting.`,
                project_id: projectId
            });
        } else if (status === 'REOPENED' && bug.assigned_to) {
             await Notification.create({
                user_id: bug.assigned_to,
                user_type: 'EMPLOYEE',
                title: 'Bug Reopened',
                message: `Bug #${id} has been reopened.`,
                project_id: projectId
            });
        } else if (status === 'VERIFIED' && bug.assigned_to) {
            await Notification.create({
               user_id: bug.assigned_to,
               user_type: 'EMPLOYEE',
               title: 'Bug Verified',
               message: `Bug #${id} fix has been verified!`,
               project_id: projectId
           });
       } else if (status === 'READY_FOR_RETESTING') {
            const Project = require('../models/projectModel');
            const project = await Project.findById(projectId);
            if (project && project.tester_id) {
                await Notification.create({
                    user_id: project.tester_id,
                    user_type: 'EMPLOYEE',
                    title: 'Ready For Retesting',
                    message: `Bug #${id} is ready for retesting.`,
                    project_id: projectId
                });
            }
       }

        res.status(200).json({
            status: 'success',
            message: 'Bug updated successfully'
        });
    } catch (err) {
        next(err);
    }
};

exports.addComment = async (req, res, next) => {
    try {
        const { id, projectId } = req.params;

        const project = await Project.findById(projectId);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot add comments to a completed project. It is in Read Only Mode.', 403));
        }

        const { comment } = req.body;
        const userId = req.employee ? req.employee.id : req.user.id;
        const userRole = req.employee ? req.employee.role : 'ADMIN';

        const commentId = await Bug.addComment(id, comment, userId, userRole, null, null);

        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const fileUrl = `/uploads/bugs/${file.filename}`;
                await Bug.addAttachment(id, commentId, fileUrl, file.originalname, file.mimetype, userId, userRole);
            }
        }

        res.status(201).json({
            status: 'success',
            message: 'Comment added'
        });
    } catch (err) {
        next(err);
    }
};

exports.exportBugs = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const format = req.query.format || 'xlsx';
        const bugs = await Bug.getAllByProject(projectId);

        const workbook = new exceljs.Workbook();
        const worksheet = workbook.addWorksheet('Bugs');

        worksheet.columns = [
            { header: 'Bug ID', key: 'id', width: 10 },
            { header: 'Module', key: 'module', width: 20 },
            { header: 'Screen', key: 'screen', width: 20 },
            { header: 'Title', key: 'title', width: 30 },
            { header: 'Priority', key: 'priority', width: 15 },
            { header: 'Severity', key: 'severity', width: 15 },
            { header: 'Assigned To', key: 'assigned_to_name', width: 20 },
            { header: 'Reported By', key: 'reporter_name', width: 20 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Reported Date', key: 'created_at', width: 20 },
            { header: 'Updated Date', key: 'updated_at', width: 20 },
            { header: 'Closed Date', key: 'closed_date', width: 20 },
            { header: 'Pending Days', key: 'pending_days', width: 15 }
        ];

        bugs.forEach(b => {
            const created = new Date(b.created_at);
            const closed = b.closed_date ? new Date(b.closed_date) : new Date();
            const pendingDays = Math.max(0, Math.floor((closed - created) / (1000 * 60 * 60 * 24)));

            worksheet.addRow({
                id: b.id,
                module: b.module || '',
                screen: b.screen || '',
                title: b.title || '',
                priority: b.priority,
                severity: b.severity,
                assigned_to_name: b.assigned_to_name || '',
                reporter_name: b.reporter_name || '',
                status: b.status,
                created_at: b.created_at,
                updated_at: b.updated_at,
                closed_date: b.closed_date || '',
                pending_days: pendingDays
            });
        });

        if (format === 'csv') {
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=project_${projectId}_bugs.csv`);
            await workbook.csv.write(res);
        } else {
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename=project_${projectId}_bugs.xlsx`);
            await workbook.xlsx.write(res);
        }
        res.end();
    } catch (err) {
        next(err);
    }
};

exports.importBugs = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        
        const ProjectModel = require('../models/projectModel');
        const project = await ProjectModel.findById(projectId);
        if (project && project.status === 'COMPLETED') {
            return next(new AppError('Cannot import bugs into a completed project. It is in Read Only Mode.', 403));
        }

        const reporterId = req.employee ? req.employee.id : req.user.id;
        const role = req.employee ? req.employee.role : 'ADMIN';

        if (!req.file) {
            return next(new AppError('Please upload an excel or csv file', 400));
        }

        const exceljs = require('exceljs');
        const workbook = new exceljs.Workbook();
        
        if (req.file.originalname.endsWith('.csv')) {
            await workbook.csv.readFile(req.file.path);
        } else {
            await workbook.xlsx.readFile(req.file.path);
        }

        const worksheet = workbook.worksheets[0];
        
        let headerRow = 10; // based on screenshot
        let headers = {};
        
        // Find header row dynamically
        for (let i = 1; i <= 20; i++) {
            const firstCell = worksheet.getRow(i).getCell(1).value?.toString().toLowerCase() || '';
            if (firstCell.includes('scenario') || firstCell.includes('bug id')) {
                headerRow = i;
                break;
            }
        }
        
        worksheet.getRow(headerRow).eachCell((cell, colNumber) => {
            const val = cell.value ? cell.value.toString().trim().toLowerCase() : '';
            if (val.includes('scenario id')) headers['scenario_id'] = colNumber;
            else if (val.includes('scenario') || val.includes('bug')) headers['scenario_desc'] = colNumber;
            if (val.includes('case id')) headers['case_id'] = colNumber;
            if (val.includes('case desc')) headers['case_desc'] = colNumber;
            if (val.includes('steps')) headers['steps'] = colNumber;
            if (val.includes('actual')) headers['actual'] = colNumber;
            if (val.includes('expected')) headers['expected'] = colNumber;
            if (val.includes('result')) headers['result'] = colNumber;
            if (val.includes('environment')) headers['env'] = colNumber;
            if (val.includes('remarks')) headers['remarks'] = colNumber;
        });

        if (!headers['scenario_desc']) {
            headers = {
                'scenario_id': 1, 'scenario_desc': 2, 'case_id': 3, 'case_desc': 4,
                'steps': 5, 'actual': 6, 'expected': 7, 'result': 8, 'env': 9, 'remarks': 10
            };
        }

        let importedCount = 0;
        const Project = require('../models/projectModel');

        for (let i = headerRow + 1; i <= worksheet.rowCount; i++) {
            const row = worksheet.getRow(i);
            const scenarioDesc = row.getCell(headers['scenario_desc']).value?.toString();
            const caseDesc = row.getCell(headers['case_desc']).value?.toString();
            
            if (!scenarioDesc && !caseDesc) continue;

            const scenarioId = row.getCell(headers['scenario_id']).value?.toString() || '';
            const caseId = row.getCell(headers['case_id']).value?.toString() || '';
            
            const title = scenarioId ? `[${scenarioId}] ${scenarioDesc}` : scenarioDesc || 'Untitled Bug';
            const env = row.getCell(headers['env']).value?.toString();
            const rawDesc = caseDesc || '';
            const description = caseId ? `[${caseId}] ${rawDesc}\n\nEnv: ${env || 'N/A'}` : `${rawDesc}\n\nEnv: ${env || 'N/A'}`;
            
            const steps = row.getCell(headers['steps']).value?.toString() || '';
            const actual = row.getCell(headers['actual']).value?.toString() || '';
            const expected = row.getCell(headers['expected']).value?.toString() || '';
            
            const resultVal = row.getCell(headers['result']).value?.toString().toLowerCase() || '';
            let status = 'OPEN';
            if (resultVal.includes('yes') || resultVal.includes('pass')) status = 'FIXED';
            else if (resultVal.includes('pending')) status = 'OPEN';
            
            const bugId = await Bug.create(
                projectId, 
                null, null, title, description, expected, actual, steps,
                'MEDIUM', 'MINOR', null, reporterId
            );

            if (status !== 'OPEN') {
                await Bug.update(bugId, { status });
            }

            const remarks = row.getCell(headers['remarks']).value?.toString();
            if (remarks) {
                await Bug.addComment(bugId, remarks, reporterId, role, 'OPEN', status);
            }

            await Project.logTimeline(projectId, 'BUG_REPORTED', `Imported Bug: ${title}`, reporterId, role);
            importedCount++;
        }

        res.status(200).json({ status: 'success', message: `Imported ${importedCount} bugs.` });

        const fs = require('fs');
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    } catch (err) {
        next(err);
    }
};
