const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Book title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  author: {
    type: String,
    required: [true, 'Author name is required'],
    trim: true,
    maxlength: [100, 'Author name cannot exceed 100 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: {
      values: [
        'Fiction', 'Non-Fiction', 'Science', 'Technology', 'History',
        'Biography', 'Self-Help', 'Business', 'Health', 'Arts',
        'Religion', 'Philosophy', 'Education', 'Children', 'Romance',
        'Mystery', 'Fantasy', 'Horror', 'Poetry', 'Other'
      ],
      message: 'Please select a valid category'
    }
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  isbn: {
    type: String,
    trim: true,
  },
  publishedYear: {
    type: Number,
    min: [1000, 'Published year must be after 1000'],
    max: [new Date().getFullYear(), 'Published year cannot be in the future'],
    validate: {
      validator: function(v) {
        // Allow undefined/null but validate if provided
        return v === undefined || v === null || (Number.isInteger(v) && v >= 1000 && v <= new Date().getFullYear());
      },
      message: 'Published year must be a valid year'
    }
  },
  totalCopies: {
    type: Number,
    required: [true, 'Total copies is required'],
    min: [1, 'Total copies must be at least 1'],
    validate: {
      validator: function(v) {
        return Number.isInteger(v) && v >= 1;
      },
      message: 'Total copies must be a positive integer'
    }
  },
  availableCopies: {
    type: Number,
    required: [true, 'Available copies is required'],
    min: [0, 'Available copies cannot be negative'],
    validate: {
      validator: function(v) {
        return Number.isInteger(v) && v >= 0;
      },
      message: 'Available copies must be a non-negative integer'
    }
  },
  coverImage: {
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String
  },
  pdfFile: {
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String
  },
  borrowedBy: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    borrowDate: {
      type: Date,
      default: Date.now
    },
    dueDate: {
      type: Date,
      default: function() {
        const date = new Date();
        date.setDate(date.getDate() + 14);
        return date;
      }
    }
  }],
  addedBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Pre-save middleware to clean up data
bookSchema.pre('save', function(next) {
  // Ensure availableCopies is set correctly
  if (this.availableCopies === undefined || this.availableCopies === null) {
    this.availableCopies = this.totalCopies;
  }

  // Clean up empty strings
  if (this.description === '') this.description = undefined;
  if (this.isbn === '') this.isbn = undefined;
  if (this.publishedYear === '') this.publishedYear = undefined;

  next();
});

// Add these below your schema definition but before export

// Check if the book is available for borrowing
bookSchema.methods.isAvailable = function() {
  return this.availableCopies > 0;
};

// Mark the book as borrowed (reduce available copies)
bookSchema.methods.borrowBook = function(userId) {
  if (this.availableCopies > 0) {
    this.availableCopies -= 1;
    this.borrowedBy.push({
      user: userId,
      borrowDate: new Date(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // 14 days from now
    });
  } else {
    throw new Error('No copies available to borrow');
  }
};

// Mark the book as returned (increase available copies)
bookSchema.methods.returnBook = function(userId) {
  // Find the borrowed record by this user which is still active
  const borrowedRecord = this.borrowedBy.find(
    (record) => record.user.toString() === userId.toString() && !record.returnDate
  );

  if (borrowedRecord) {
    borrowedRecord.returnDate = new Date();
    this.availableCopies += 1;
  } else {
    throw new Error('This user has not borrowed this book or already returned it');
  }
};


module.exports = mongoose.model('Book', bookSchema);
