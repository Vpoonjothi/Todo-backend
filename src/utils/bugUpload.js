const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = 'uploads/bugs';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, `bug-${uniqueSuffix}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedExtensions = [
        '.jpg', '.jpeg', '.png', '.webp', 
        '.mp4', '.mov', '.avi',
        '.pdf', '.doc', '.docx', '.txt', '.xls', '.xlsx', '.csv',
        '.zip', '.rar', '.log'
    ];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedExtensions.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Not supported.'), false);
    }
};

const bugUpload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit to support videos
    }
});

module.exports = bugUpload;
