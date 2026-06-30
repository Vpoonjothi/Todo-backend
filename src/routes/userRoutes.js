const express = require('express');
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.protect);

// Only Admin can access these routes
router.use(authMiddleware.restrictTo('ADMIN'));

router
    .route('/')
    .get(userController.getUsers)
    .post(userController.createUser);

router
    .route('/:id')
    .patch(userController.updateUser)
    .delete(userController.deleteUser);

module.exports = router;
