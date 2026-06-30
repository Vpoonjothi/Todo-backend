const express = require('express');
const router = express.Router();
const premiumSchoolController = require('../controllers/premiumSchoolController');
const authMiddleware = require('../middleware/authMiddleware');
const followupController = require('../controllers/followupController');

// All premium school routes are protected
router.use(authMiddleware.protect);

router.get('/', premiumSchoolController.getAllPremiumSchools);
router.post('/', premiumSchoolController.createPremiumSchool);
router.get('/districts', premiumSchoolController.getDistricts);
router.get('/:id', premiumSchoolController.getPremiumSchoolById);

router.patch('/:id', premiumSchoolController.updatePremiumSchool);
router.delete('/:id', authMiddleware.restrictTo('ADMIN'), premiumSchoolController.deletePremiumSchool);

// Follow-up routes (reuse existing followup controller)
router.post('/:id/followups', followupController.addFollowUp);
router.get('/:id/history', followupController.getHistory);

module.exports = router;
