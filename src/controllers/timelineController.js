const Project = require('../models/projectModel');
const AppError = require('../utils/AppError');

exports.getTimeline = async (req, res, next) => {
    try {
        const { projectId } = req.params;
        const timeline = await Project.getTimeline(projectId);
        
        res.status(200).json({
            status: 'success',
            data: { timeline }
        });
    } catch (err) {
        next(err);
    }
};
