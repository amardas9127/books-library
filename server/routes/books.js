const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');
const mongoose = require('mongoose'); // Add this import

// Import controller functions
const {
  getBooks,
  getBook,
  addBook,
  updateBook,
  deleteBook,
  getCategories
} = require('../controllers/booksController');

// Import file upload middleware
const { uploadBookFiles, handleMulterError } = require('../middleware/fileUpload');

// Updated middleware with valid ObjectId (or make it optional)
const simpleProtect = (req, res, next) => {
  // Option 1: Use a valid ObjectId
  req.user = { 
    id: new mongoose.Types.ObjectId(), // Generate valid ObjectId
    role: 'admin' 
  };
  next();
  
  // Option 2: Don't set user at all (uncomment this instead)
  // req.user = null;
  // next();
};

// File serving routes
// @desc    Serve cover image
// @route   GET /api/books/files/cover/:filename
// @access  Public
router.get('/files/cover/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads/covers', filename);
    
    console.log('🖼️ Serving cover image:', filePath);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Cover image not found'
      });
    }

    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Set appropriate headers for images
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'image/jpeg'; // default
    
    if (ext === '.png') contentType = 'image/png';
    else if (ext === '.gif') contentType = 'image/gif';
    else if (ext === '.webp') contentType = 'image/webp';
    else if (ext === '.svg') contentType = 'image/svg+xml';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving cover image:', error);
    res.status(500).json({
      success: false,
      message: 'Error serving cover image'
    });
  }
});

// @desc    Serve PDF file
// @route   GET /api/books/files/pdf/:filename
// @access  Public
router.get('/files/pdf/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads/books', filename);
    
    console.log('📄 Serving PDF file:', filePath);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'PDF file not found'
      });
    }

    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Set appropriate headers for PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=86400'); // Cache for 1 day
    
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving PDF file:', error);
    res.status(500).json({
      success: false,
      message: 'Error serving PDF file'
    });
  }
});

router.get('/files/pdf/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads/books', filename);
    
    console.log('📄 Serving PDF file:', filePath);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'PDF file not found'
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving PDF file:', error);
    res.status(500).json({
      success: false,
      message: 'Error serving PDF file'
    });
  }
});

// Public routes
router.get('/categories', getCategories);
router.get('/', getBooks);
router.get('/:id', getBook);

// Protected routes with file upload support
router.post('/', simpleProtect, uploadBookFiles, handleMulterError, addBook);
router.put('/:id', simpleProtect, uploadBookFiles, handleMulterError, updateBook);
router.delete('/:id', simpleProtect, deleteBook);

module.exports = router;
