const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  borrowBook,
  returnBook,
  getUserBorrowedBooks
} = require('../controllers/borrowController');

const router = express.Router();

// All routes are protected
router.use(protect);

router.get('/my-books', getUserBorrowedBooks);
router.post('/:bookId', borrowBook);
router.post('/return/:bookId', returnBook);

module.exports = router;