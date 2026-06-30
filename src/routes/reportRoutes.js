const express = require('express');
const reportController = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All reporting routes are restricted to authenticated users
router.use(authMiddleware.protect);

router.get('/schools', reportController.getSchoolsReport);
router.get('/appointments', reportController.getAppointmentsReport);
router.get('/followups', reportController.getFollowupsReport);

module.exports = router;
