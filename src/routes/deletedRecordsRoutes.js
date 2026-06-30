const express = require('express');
const router = express.Router();
const deletedRecordsController = require('../controllers/deletedRecordsController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware.protect);
router.use(authMiddleware.restrictTo('ADMIN'));

router.get('/', deletedRecordsController.getRecentlyDeleted);
router.post('/restore', deletedRecordsController.restoreRecord);
router.post('/permanent-delete', deletedRecordsController.permanentDeleteRecord);

module.exports = router;
