const express = require('express');
const router = express.Router();
const employeeAuthController = require('../controllers/employeeAuthController');

router.post('/login', employeeAuthController.loginEmployee);

module.exports = router;
