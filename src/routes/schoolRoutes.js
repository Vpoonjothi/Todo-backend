const express = require('express');
const router = express.Router();
const schoolController = require('../controllers/schoolController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const followupController = require('../controllers/followupController');
const { validateSchool } = require('../middleware/schoolValidation');

// All school routes are protected
router.use(authMiddleware.protect);

router.get('/', schoolController.getAllSchools);
router.get('/deleted', authMiddleware.restrictTo('ADMIN'), schoolController.getDeletedSchools);
router.post('/', validateSchool, schoolController.createSchool);
router.get('/districts', schoolController.getDistricts);

router.post('/upload', upload.single('file'), schoolController.uploadSchools);

router.patch('/:id/assign', authMiddleware.restrictTo('ADMIN'), schoolController.assignSchool);
router.patch('/:id', validateSchool, schoolController.updateSchool);
router.delete('/:id', authMiddleware.restrictTo('ADMIN'), schoolController.deleteSchool);

router.post('/:id/followups', followupController.addFollowUp);
router.get('/:id/history', followupController.getHistory);

module.exports = router;
