const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware.protect);

// Authenticated users and Admin can see stats
router.get('/', dashboardController.getStats);
router.get('/summary', dashboardController.getStats);
router.get('/stats', dashboardController.getStats);

module.exports = router;
