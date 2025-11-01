const User = require('../models/User');
const Book = require('../models/Book');

// @desc    Borrow a book
// @route   POST /api/borrow/:bookId
// @access  Private
const borrowBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.bookId);
    const user = await User.findById(req.user.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    if (!book.isAvailable()) {
      return res.status(400).json({
        success: false,
        message: 'Book is not available for borrowing'
      });
    }

    // Check if user already borrowed this book
    const alreadyBorrowed = user.borrowedBooks.some(
      borrowed => borrowed.book.toString() === book._id.toString() && !borrowed.returned
    );

    if (alreadyBorrowed) {
      return res.status(400).json({
        success: false,
        message: 'You have already borrowed this book'
      });
    }

    // Check borrowing limit (max 5 books)
    const activeBorrowedBooks = user.getActiveBorrowedBooks();
    if (activeBorrowedBooks.length >= 5) {
      return res.status(400).json({
        success: false,
        message: 'You have reached the maximum borrowing limit (5 books)'
      });
    }

    // Borrow the book
    book.borrowBook(user._id);
    user.borrowedBooks.push({
      book: book._id,
      borrowDate: new Date(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    });

    await Promise.all([book.save(), user.save()]);

    res.status(200).json({
      success: true,
      message: 'Book borrowed successfully',
      data: { 
        book, 
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) 
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Return a book
// @route   POST /api/borrow/return/:bookId
// @access  Private
const returnBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.bookId);
    const user = await User.findById(req.user.id);

    if (!book || !user) {
      return res.status(404).json({
        success: false,
        message: 'Book or user not found'
      });
    }

    // Find the borrowed book record
    const borrowedBookIndex = user.borrowedBooks.findIndex(
      borrowed => borrowed.book.toString() === book._id.toString() && !borrowed.returned
    );

    if (borrowedBookIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You have not borrowed this book'
      });
    }

    // Return the book
    user.borrowedBooks[borrowedBookIndex].returned = true;
    user.borrowedBooks[borrowedBookIndex].returnDate = new Date();
    book.returnBook(user._id);

    await Promise.all([book.save(), user.save()]);

    res.status(200).json({
      success: true,
      message: 'Book returned successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's borrowed books
// @route   GET /api/borrow/my-books
// @access  Private
const getUserBorrowedBooks = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('borrowedBooks.book', 'title author category availableCopies totalCopies pdfFile'); // Added pdfFile here

    const activeBorrowedBooks = user.borrowedBooks.filter(book => !book.returned);
    const borrowHistory = user.borrowedBooks.filter(book => book.returned);

    res.status(200).json({
      success: true,
      data: {
        activeBorrowedBooks,
        borrowHistory,
        totalBorrowed: user.borrowedBooks.length
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  borrowBook,
  returnBook,
  getUserBorrowedBooks
};