const express = require('express');
const projectController = require('../controllers/projectController');
const universalAuth = require('../middleware/universalAuth');
const upload = require('../utils/upload');
const conversationRoutes = require('./conversationRoutes');

const router = express.Router();

// Use universal auth to allow both admins and employees
router.use(universalAuth.protectAny);

router.post('/', projectController.createProject); // Controller logic handles restriction to Admin
router.get('/', projectController.getAllProjects); // Controller filters by employeeId if needed
router.get('/:id', projectController.getProjectById);
router.put('/:id', projectController.updateProject); // Controller logic restricts to Admin
router.patch('/:id/status', upload.single('reviewFile'), projectController.updateProjectStatus); // Shared, but restricted logic
router.get('/:id/history', projectController.getProjectHistory);
router.delete('/:id', projectController.deleteProject); // Controller logic restricts to Admin

const bugRoutes = require('./bugRoutes');
const deploymentRoutes = require('./deploymentRoutes');
const timelineRoutes = require('./timelineRoutes');

router.use('/:projectId/conversations', conversationRoutes);
router.use('/:projectId/bugs', bugRoutes);
router.use('/:projectId/deployments', deploymentRoutes);
router.use('/:projectId/timeline', timelineRoutes);

module.exports = router;
