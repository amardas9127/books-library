const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');

// Ensure upload directories exist
const uploadDir = path.join(__dirname, '../uploads');
const booksDir = path.join(uploadDir, 'books');
const coversDir = path.join(uploadDir, 'covers');

// Create directories if they don't exist
fs.ensureDirSync(booksDir);
fs.ensureDirSync(coversDir);

console.log('📁 Upload directories created:');
console.log('  - Books:', booksDir);
console.log('  - Covers:', coversDir);

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (file.fieldname === 'coverImage') {
      cb(null, coversDir);
    } else if (file.fieldname === 'pdfFile') {
      cb(null, booksDir);
    } else {
      cb(new Error('Unexpected field name: ' + file.fieldname), null);
    }
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const filename = file.fieldname + '-' + uniqueSuffix + ext;
    console.log(`📄 Generating filename: ${filename} for field: ${file.fieldname}`);
    cb(null, filename);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  console.log(`🔍 Filtering file: ${file.originalname}, field: ${file.fieldname}, type: ${file.mimetype}`);
  
  if (file.fieldname === 'coverImage') {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for cover image!'), false);
    }
  } else if (file.fieldname === 'pdfFile') {
    // Accept only PDF files
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed for book content!'), false);
    }
  } else {
    cb(new Error('Unexpected field name: ' + file.fieldname), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max file size
  }
});

// Middleware for uploading book files
const uploadBookFiles = upload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'pdfFile', maxCount: 1 }
]);

// Error handling middleware
const handleMulterError = (err, req, res, next) => {
  console.error('📁 Multer error:', err);
  
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 50MB.'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected file field: ' + err.field
      });
    }
  }
  
  if (err.message.includes('Only')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  
  return res.status(500).json({
    success: false,
    message: 'File upload error: ' + err.message
  });
};

module.exports = {
  uploadBookFiles,
  handleMulterError
};
