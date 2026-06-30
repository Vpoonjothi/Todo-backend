const express = require('express');
const conversationController = require('../controllers/conversationController');
const universalAuth = require('../middleware/universalAuth');

const router = express.Router({ mergeParams: true });

router.use(universalAuth.protectAny);

const bugUpload = require('../utils/bugUpload');

router.route('/')
    .get(conversationController.getConversations)
    .post(bugUpload.array('attachments', 10), conversationController.sendMessage);

module.exports = router;
