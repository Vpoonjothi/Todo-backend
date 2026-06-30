const express = require('express');
const router = express.Router();
const testingController = require('./testing.controller');
const universalAuth = require('../../middleware/universalAuth'); // Use universal auth
const upload = require('../../utils/upload'); // Corrected upload path

// Session Routes
router.post('/session', universalAuth.protectAny, testingController.createSession);
router.get('/session', universalAuth.protectAny, testingController.getSessions);

// Issue Routes
router.post('/issue', universalAuth.protectAny, upload.single('file'), testingController.createIssue);
router.get('/issue/:sessionId', universalAuth.protectAny, testingController.getIssues);
router.patch('/issue/:id/status', universalAuth.protectAny, testingController.updateIssueStatus);

module.exports = router;
