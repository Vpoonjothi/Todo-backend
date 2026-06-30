const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/register', authController.register); // For initial setup/admin creation
router.post('/login', authController.login);

module.exports = router;
