const express = require('express');
const router = express.Router();
const auditLogController = require('../controllers/auditLogController');
const { protect } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// GET /api/audit-logs - Get all audit logs (admin only)
router.get('/', auditLogController.getAllAuditLogs);

module.exports = router;
