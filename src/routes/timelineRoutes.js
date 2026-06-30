const express = require('express');
const timelineController = require('../controllers/timelineController');
const universalAuth = require('../middleware/universalAuth');

const router = express.Router({ mergeParams: true });

router.use(universalAuth.protectAny);

router.route('/')
    .get(timelineController.getTimeline);

module.exports = router;
