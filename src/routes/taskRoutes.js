const express = require('express');
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware.protect);

router
    .route('/')
    .get(taskController.getTasks)
    .post(authMiddleware.restrictTo('ADMIN'), taskController.createTask);

router
    .route('/:id')
    .patch(taskController.updateTask)
    .delete(authMiddleware.restrictTo('ADMIN'), taskController.deleteTask);

module.exports = router;
