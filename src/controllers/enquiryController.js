const SchoolEnquiry = require('../models/enquiryModel');
const AppError = require('../utils/AppError');

const normalizeStatus = (status) => {
    if (!status) return 'New';
    const s = String(status).trim();
    if (s === 'Not Yet Followed Up') return 'New';
    if (s === 'PENDING') return 'Contacted';
    if (s === 'CONFIRMED') return 'Converted';
    if (s === 'CLOSED') return 'Closed';
    return s;
};

exports.createEnquiry = async (req, res, next) => {
    try {
        console.log('--- DEBUG START ---');
        console.log('Received Body:', JSON.stringify(req.body, null, 2));

        const { school_name, mobile_number, email } = req.body;

        if (!school_name || !mobile_number || !email) {
            console.log('Validation Failed: Missing fields');
            return next(new AppError('Please provide school name, mobile number and email.', 400));
        }

        console.log(`New Enquiry Received from ${req.body.source || 'Website'}: ${school_name}`);

        const data = { ...req.body };
        if (data.status) data.status = normalizeStatus(data.status);

        const enquiryId = await SchoolEnquiry.create(data);
        console.log('Insert Success. New ID:', enquiryId);
        console.log('--- DEBUG END ---');

        res.status(201).json({
            status: 'success',
            data: { id: enquiryId }
        });
    } catch (err) {
        next(err);
    }
};

exports.getAllEnquiries = async (req, res, next) => {
    try {
        const result = await SchoolEnquiry.findAll(req.query);

        res.status(200).json({
            status: 'success',
            data: result
        });
    } catch (err) {
        next(err);
    }
};

exports.updateEnquiryStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const normalizedStatus = normalizeStatus(status);
        if (!['New', 'Contacted', 'Converted', 'Closed'].includes(normalizedStatus)) {
            return next(new AppError('Invalid status.', 400));
        }

        const updated = await SchoolEnquiry.updateStatus(id, normalizedStatus);

        if (!updated) {
            return next(new AppError('Enquiry not found.', 404));
        }

        res.status(200).json({
            status: 'success',
            message: 'Status updated successfully'
        });
    } catch (err) {
        next(err);
    }
};

exports.deleteEnquiry = async (req, res, next) => {
    try {
        const { id } = req.params;
        const deleted = await SchoolEnquiry.delete(id);

        if (!deleted) {
            return next(new AppError('Enquiry not found.', 404));
        }

        res.status(200).json({
            status: 'success',
            message: 'Enquiry deleted successfully'
        });
    } catch (err) {
        next(err);
    }
};
