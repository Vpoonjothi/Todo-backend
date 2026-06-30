const express = require('express');
const notificationController = require('../controllers/notificationController');
const universalAuth = require('../middleware/universalAuth');

const router = express.Router();

router.use(universalAuth.protectAny);

router.route('/')
    .get(notificationController.getNotifications);

router.route('/mark-all-read')
    .put(notificationController.markAllAsRead);

router.route('/:id/read')
    .put(notificationController.markAsRead);

module.exports = router;
