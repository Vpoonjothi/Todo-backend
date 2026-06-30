const express = require('express');
const employeeController = require('../controllers/employeeController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.protect);

// Admin and Tester can manage employees
router.use(authMiddleware.restrictTo('ADMIN', 'TESTER'));

router
    .route('/')
    .get(employeeController.getEmployees)
    .post(employeeController.createEmployee);

router
    .route('/:id')
    .patch(employeeController.updateEmployee)
    .delete(employeeController.deleteEmployee);

router
    .route('/:id/reassign-and-resign')
    .post(employeeController.reassignAndResignEmployee);

module.exports = router;
