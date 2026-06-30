const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware.protect);

router.get('/', appointmentController.getAppointments);
router.patch('/:id', appointmentController.updateStatus);
router.delete('/:id', appointmentController.deleteAppointment);

module.exports = router;
