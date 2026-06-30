const express = require('express');
const bugController = require('../controllers/bugController');
const universalAuth = require('../middleware/universalAuth');
const bugUpload = require('../utils/bugUpload');

const router = express.Router({ mergeParams: true }); // mergeParams to access projectId

// Use universal auth to allow admins, testers, and developers
router.use(universalAuth.protectAny);

router.route('/')
    .get(bugController.getBugs)
    .post(bugUpload.array('attachments', 10), bugController.createBug);

router.route('/export')
    .get(bugController.exportBugs);

router.route('/import')
    .post(bugUpload.single('file'), bugController.importBugs);

router.route('/:id')
    .get(bugController.getBugDetails);

router.route('/:id/status')
    .patch(bugUpload.array('attachments', 10), bugController.updateBugStatus);

router.route('/:id/comments')
    .post(bugUpload.array('attachments', 10), bugController.addComment);

module.exports = router;
