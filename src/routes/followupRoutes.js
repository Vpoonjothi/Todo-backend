const express = require('express');
const followupController = require('../controllers/followupController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.protect);

// GET all follow-ups (filtered by RBAC in controller)
router.get('/', followupController.getFollowUps);
// DELETE follow-up by school ID
router.delete('/:id', followupController.deleteFollowUp);

module.exports = router;
