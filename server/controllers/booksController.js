const Book = require('../models/Book');
const path = require('path');
const fs = require('fs-extra');

// @desc    Get all books with pagination and filters
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Build query
    let query = {};

    // Search by title, author, or category
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { author: { $regex: req.query.search, $options: 'i' } },
        { category: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Filter by category
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Filter by availability
    if (req.query.available === 'true') {
      query.availableCopies = { $gt: 0 };
    }

    // Sort options
    let sortBy = {};
    if (req.query.sortBy) {
      const parts = req.query.sortBy.split(':');
      sortBy[parts[0]] = parts[1] === 'desc' ? -1 : 1;
    } else {
      sortBy.createdAt = -1; // Default sort by newest
    }

    // Execute query
    const books = await Book.find(query)
      .populate('addedBy', 'name')
      .sort(sortBy)
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const total = await Book.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      count: books.length,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      data: { books }
    });
  } catch (error) {
    console.error('Error in getBooks:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching books',
      error: error.message
    });
  }
};

// @desc    Get single book
// @route   GET /api/books/:id
// @access  Public
const getBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate('addedBy', 'name')
      .populate('borrowedBy.user', 'name email');

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { book }
    });
  } catch (error) {
    console.error('Error in getBook:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching book',
      error: error.message
    });
  }
};

// @desc    Add new book
// @route   POST /api/books
// @access  Private (Admin only)
const addBook = async (req, res) => {
  try {
    console.log('🚀 ADD BOOK REQUEST RECEIVED');
    console.log('📝 Request body:', JSON.stringify(req.body, null, 2));
    console.log('📁 Request files:', req.files ? Object.keys(req.files) : 'No files');
    console.log('🌐 Content-Type:', req.headers['content-type']);

    // Validate required fields
    const requiredFields = ['title', 'author', 'category'];
    const missingFields = [];

    for (const field of requiredFields) {
      if (!req.body[field] || req.body[field].trim() === '') {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      console.log('❌ Missing required fields:', missingFields);
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
        errors: missingFields.reduce((acc, field) => {
          acc[field] = `${field} is required`;
          return acc;
        }, {})
      });
    }

    // Parse and validate numeric fields
    let totalCopies = 1;
    if (req.body.totalCopies) {
      totalCopies = parseInt(req.body.totalCopies);
      if (isNaN(totalCopies) || totalCopies < 1) {
        console.log('❌ Invalid totalCopies:', req.body.totalCopies);
        return res.status(400).json({
          success: false,
          message: 'Total copies must be a positive number',
          errors: { totalCopies: 'Total copies must be a positive number' }
        });
      }
    }

    let publishedYear;
    if (req.body.publishedYear && req.body.publishedYear.trim() !== '') {
      publishedYear = parseInt(req.body.publishedYear);
      const currentYear = new Date().getFullYear();
      if (isNaN(publishedYear) || publishedYear < 1000 || publishedYear > currentYear) {
        console.log('❌ Invalid publishedYear:', req.body.publishedYear);
        return res.status(400).json({
          success: false,
          message: `Published year must be between 1000 and ${currentYear}`,
          errors: { publishedYear: `Published year must be between 1000 and ${currentYear}` }
        });
      }
    }

    // Validate category
    const validCategories = [
      'Fiction', 'Non-Fiction', 'Science', 'Technology', 'History',
      'Biography', 'Self-Help', 'Business', 'Health', 'Arts',
      'Religion', 'Philosophy', 'Education', 'Children', 'Romance',
      'Mystery', 'Fantasy', 'Horror', 'Poetry', 'Other'
    ];

    if (!validCategories.includes(req.body.category)) {
      console.log('❌ Invalid category:', req.body.category);
      return res.status(400).json({
        success: false,
        message: 'Please select a valid category',
        errors: { category: 'Please select a valid category' }
      });
    }

    // Prepare book data
    const bookData = {
      title: req.body.title.trim(),
      author: req.body.author.trim(),
      category: req.body.category,
      description: req.body.description ? req.body.description.trim() : '',
      totalCopies: totalCopies,
      availableCopies: totalCopies,
      publishedYear: publishedYear,
      isbn: req.body.isbn ? req.body.isbn.trim() : undefined,
      addedBy: req.user ? req.user.id : undefined
    };

    // Handle file uploads
    if (req.files) {
      console.log('📁 Processing uploaded files...');
      
      if (req.files.coverImage && req.files.coverImage.length > 0) {
        const coverFile = req.files.coverImage[0];
        console.log('🖼️ Cover image uploaded:', coverFile.filename);
        bookData.coverImage = {
          filename: coverFile.filename,
          originalName: coverFile.originalname,
          mimetype: coverFile.mimetype,
          size: coverFile.size,
          url: `/api/books/files/cover/${coverFile.filename}`
        };
      }

      if (req.files.pdfFile && req.files.pdfFile.length > 0) {
        const pdfFile = req.files.pdfFile[0];
        console.log('📄 PDF file uploaded:', pdfFile.filename);
        bookData.pdfFile = {
          filename: pdfFile.filename,
          originalName: pdfFile.originalname,
          mimetype: pdfFile.mimetype,
          size: pdfFile.size,
          url: `/api/books/files/pdf/${pdfFile.filename}`
        };
      }
    }

    console.log('💾 Final book data to save:', JSON.stringify(bookData, null, 2));

    // Create the book
    const book = await Book.create(bookData);
    
    if (book.addedBy) {
      await book.populate('addedBy', 'name');
    }
    
    console.log('✅ Book created successfully with ID:', book._id);

    res.status(201).json({
      success: true,
      message: 'Book added successfully',
      data: { book }
    });

  } catch (error) {
    console.log('❌ ERROR in addBook:', error);
    console.log('❌ Error name:', error.name);
    console.log('❌ Error message:', error.message);
    
    // Clean up uploaded files if book creation fails
    if (req.files) {
      const fs = require('fs-extra');
      if (req.files.coverImage) {
        fs.unlink(req.files.coverImage[0].path).catch(console.error);
      }
      if (req.files.pdfFile) {
        fs.unlink(req.files.pdfFile[0].path).catch(console.error);
      }
    }
    
    if (error.name === 'ValidationError') {
      console.log('❌ Mongoose validation errors:');
      const validationErrors = {};
      for (let field in error.errors) {
        const errorMsg = error.errors[field].message;
        console.log(`  - ${field}: ${errorMsg}`);
        validationErrors[field] = errorMsg;
      }
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    if (error.code === 11000) {
      // Duplicate key error
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists`,
        errors: { [field]: `This ${field} is already taken` }
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while creating book',
      error: error.message
    });
  }
};


// @desc    Update book
// @route   PUT /api/books/:id
// @access  Private (Admin only)
// @desc    Update book
// @route   PUT /api/books/:id
// @access  Private (Admin only)
const updateBook = async (req, res) => {
  try {
    console.log('🔄 UPDATE BOOK REQUEST RECEIVED');
    console.log('📝 Book ID:', req.params.id);
    console.log('📝 Request body:', JSON.stringify(req.body, null, 2));
    console.log('📁 Request files:', req.files ? Object.keys(req.files) : 'No files');

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    const updateData = { ...req.body };

    // Parse numeric fields
    if (updateData.totalCopies) {
      updateData.totalCopies = parseInt(updateData.totalCopies);
      if (isNaN(updateData.totalCopies) || updateData.totalCopies < 1) {
        return res.status(400).json({
          success: false,
          message: 'Total copies must be a positive number',
          errors: { totalCopies: 'Total copies must be a positive number' }
        });
      }
    }

    if (updateData.publishedYear && updateData.publishedYear.trim() !== '') {
      updateData.publishedYear = parseInt(updateData.publishedYear);
      const currentYear = new Date().getFullYear();
      if (isNaN(updateData.publishedYear) || updateData.publishedYear < 1000 || updateData.publishedYear > currentYear) {
        return res.status(400).json({
          success: false,
          message: `Published year must be between 1000 and ${currentYear}`,
          errors: { publishedYear: `Published year must be between 1000 and ${currentYear}` }
        });
      }
    }

    // Check for ISBN duplication (exclude current book)
    if (updateData.isbn && updateData.isbn.trim() !== '') {
      updateData.isbn = updateData.isbn.trim();
      
      // Only check for duplicates if ISBN is actually changing
      if (updateData.isbn !== book.isbn) {
        const existingBook = await Book.findOne({ 
          isbn: updateData.isbn,
          _id: { $ne: req.params.id } // Exclude current book from search
        });

        if (existingBook) {
          return res.status(400).json({
            success: false,
            message: 'A book with this ISBN already exists',
            errors: { isbn: 'This ISBN is already taken' }
          });
        }
      }
    } else {
      // If ISBN is empty, set it to undefined to remove it
      updateData.isbn = undefined;
    }

    // Handle file uploads if present
    if (req.files) {
      console.log('📁 Processing file updates...');
      
      if (req.files.coverImage && req.files.coverImage.length > 0) {
        // Delete old cover image if exists
        if (book.coverImage && book.coverImage.filename) {
          const oldCoverPath = path.join(__dirname, '../uploads/covers', book.coverImage.filename);
          fs.unlink(oldCoverPath).catch(console.error);
        }

        const coverFile = req.files.coverImage[0];
        console.log('🖼️ New cover image uploaded:', coverFile.filename);
        updateData.coverImage = {
          filename: coverFile.filename,
          originalName: coverFile.originalname,
          mimetype: coverFile.mimetype,
          size: coverFile.size,
          url: `/api/books/files/cover/${coverFile.filename}`
        };
      }

      if (req.files.pdfFile && req.files.pdfFile.length > 0) {
        // Delete old PDF if exists
        if (book.pdfFile && book.pdfFile.filename) {
          const oldPdfPath = path.join(__dirname, '../uploads/books', book.pdfFile.filename);
          fs.unlink(oldPdfPath).catch(console.error);
        }

        const pdfFile = req.files.pdfFile[0];
        console.log('📄 New PDF file uploaded:', pdfFile.filename);
        updateData.pdfFile = {
          filename: pdfFile.filename,
          originalName: pdfFile.originalname,
          mimetype: pdfFile.mimetype,
          size: pdfFile.size,
          url: `/api/books/files/pdf/${pdfFile.filename}`
        };
      }
    }

    // Update available copies if total copies changed
    if (updateData.totalCopies && updateData.totalCopies !== book.totalCopies) {
      const borrowedCount = book.borrowedBy ? book.borrowedBy.length : 0;
      updateData.availableCopies = Math.max(0, updateData.totalCopies - borrowedCount);
    }

    console.log('💾 Update data:', JSON.stringify(updateData, null, 2));

    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    ).populate('addedBy', 'name');

    console.log('✅ Book updated successfully:', updatedBook._id);

    res.status(200).json({
      success: true,
      message: 'Book updated successfully',
      data: { book: updatedBook }
    });
  } catch (error) {
    console.error('❌ Error in updateBook:', error);
    
    // Clean up uploaded files if update fails
    if (req.files) {
      if (req.files.coverImage) {
        fs.unlink(req.files.coverImage[0].path).catch(console.error);
      }
      if (req.files.pdfFile) {
        fs.unlink(req.files.pdfFile[0].path).catch(console.error);
      }
    }

    if (error.name === 'ValidationError') {
      const validationErrors = {};
      for (let field in error.errors) {
        validationErrors[field] = error.errors[field].message;
      }
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    if (error.code === 11000) {
      // Handle duplicate key errors
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists`,
        errors: { [field]: `This ${field} is already taken` }
      });
    }
    
    res.status(400).json({
      success: false,
      message: 'Failed to update book',
      error: error.message
    });
  }
};


// @desc    Delete book
// @route   DELETE /api/books/:id
// @access  Private (Admin only)
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    // Check if book is currently borrowed
    if (book.borrowedBy && book.borrowedBy.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete book that is currently borrowed'
      });
    }

    // Delete associated files
    if (book.coverImage && book.coverImage.filename) {
      const coverPath = path.join(__dirname, '../uploads/covers', book.coverImage.filename);
      fs.unlink(coverPath).catch(console.error);
    }

    if (book.pdfFile && book.pdfFile.filename) {
      const pdfPath = path.join(__dirname, '../uploads/books', book.pdfFile.filename);
      fs.unlink(pdfPath).catch(console.error);
    }

    await Book.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    console.error('Error in deleteBook:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete book',
      error: error.message
    });
  }
};

// @desc    Get book categories
// @route   GET /api/books/categories
// @access  Public
const getCategories = async (req, res) => {
  try {
    const categories = [
      'Fiction', 'Non-Fiction', 'Science', 'Technology', 'History',
      'Biography', 'Self-Help', 'Business', 'Health', 'Arts',
      'Religion', 'Philosophy', 'Education', 'Children', 'Romance',
      'Mystery', 'Fantasy', 'Horror', 'Poetry', 'Other'
    ];

    res.status(200).json({
      success: true,
      data: { categories: categories.sort() }
    });
  } catch (error) {
    console.error('Error in getCategories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
};

module.exports = {
  getBooks,
  getBook,
  addBook,
  updateBook,
  deleteBook,
  getCategories
};
