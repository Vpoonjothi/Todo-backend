const express = require('express');
const enquiryController = require('../controllers/enquiryController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Public route for creating enquiries
router.post('/', enquiryController.createEnquiry);

// Protected routes (User & Admin)
router.use(authMiddleware.protect);

router.get('/', enquiryController.getAllEnquiries);

// Admin only routes
router.use(authMiddleware.restrictTo('ADMIN'));

router.patch('/:id', enquiryController.updateEnquiryStatus);
router.delete('/:id', enquiryController.deleteEnquiry);

module.exports = router;
