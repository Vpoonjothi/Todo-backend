const testingService = require('./testing.service');
const AppError = require('../../utils/AppError');

const createSession = async (req, res, next) => {
    try {
        const session = await testingService.createSession({
            ...req.body,
            createdBy: req.user ? req.user.id : null
        });
        res.status(201).json({
            status: 'success',
            data: { session }
        });
    } catch (err) {
        next(err);
    }
};

const getSessions = async (req, res, next) => {
    try {
        const sessions = await testingService.getSessions();
        res.status(200).json({
            status: 'success',
            data: { sessions }
        });
    } catch (err) {
        next(err);
    }
};

const createIssue = async (req, res, next) => {
    try {
        const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;
        const issue = await testingService.createIssue({
            ...req.body,
            fileUrl,
            createdBy: req.user ? req.user.id : null
        });
        res.status(201).json({
            status: 'success',
            data: { issue }
        });
    } catch (err) {
        next(err);
    }
};

const getIssues = async (req, res, next) => {
    try {
        const issues = await testingService.getIssuesBySession(req.params.sessionId);
        res.status(200).json({
            status: 'success',
            data: { issues }
        });
    } catch (err) {
        next(err);
    }
};

const updateIssueStatus = async (req, res, next) => {
    try {
        await testingService.updateIssueStatus(req.params.id, req.body.status);
        res.status(200).json({
            status: 'success',
            message: 'Status updated successfully'
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    createSession,
    getSessions,
    createIssue,
    getIssues,
    updateIssueStatus
};
