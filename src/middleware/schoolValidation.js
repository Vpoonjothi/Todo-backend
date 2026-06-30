const { body, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const validateSchool = [
    body('name')
        .trim()
        .custom((value) => {
            if (!value || value.replace(/\s/g, '').length === 0) {
                throw new Error('School name is required.');
            }
            return true;
        })
        .isLength({ min: 3, max: 100 }).withMessage('Maximum 100 characters.')
        .matches(/^[a-zA-Z0-9\s&\-\.'\(\),]+$/).withMessage('Invalid characters.'),
    
    body('district')
        .trim()
        .notEmpty().withMessage('District is required.')
        .isLength({ min: 2, max: 50 }).withMessage('District is required.'),
    
    body('board')
        .trim()
        .notEmpty().withMessage('Please select a valid board.')
        .isIn(['CBSE', 'STATE']).withMessage('Please select a valid board.'),

    body('status')
        .trim()
        .notEmpty().withMessage('Please select a valid status.')
        .isIn(['PENDING', 'CONFIRMED', 'CLOSED']).withMessage('Please select a valid status.'),

    body('landline')
        .optional({ checkFalsy: true })
        .trim()
        .matches(/^0\d{9,10}$/).withMessage('Enter a valid landline number.'),

    body('mobile')
        .trim()
        .notEmpty().withMessage('Mobile number is required.')
        .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number.'),

    body('email')
        .optional({ checkFalsy: true })
        .trim()
        .toLowerCase()
        .matches(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/).withMessage('Enter a valid email address.')
        .isLength({ max: 100 }).withMessage('Maximum 100 characters.'),

    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            // Format for frontend mapping
            return res.status(400).json({
                status: 'error',
                message: errors.array()[0].msg,
                errors: errors.array()
            });
        }
        next();
    }
];

module.exports = {
    validateSchool
};
