const express = require('express');
const deploymentController = require('../controllers/deploymentController');
const universalAuth = require('../middleware/universalAuth');

const router = express.Router({ mergeParams: true });

router.use(universalAuth.protectAny);

const bugUpload = require('../utils/bugUpload');

router.route('/')
    .get(deploymentController.getDeployments)
    .post(bugUpload.array('documents', 5), deploymentController.createDeployment);

router.route('/:id/status')
    .patch(deploymentController.updateDeploymentStatus);

module.exports = router;
