const express = require('express');
const { body } = require('express-validator');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validationMiddleware');
const {
  getAllUsers,
  getUser,
  updateUserRole,
  toggleUserStatus,
  deleteUser,
  getAdminStats
} = require('../controllers/usersController');

const router = express.Router();

// All routes require admin access
router.use(protect);
router.use(authorize('admin'));

// Validation rules
const roleValidation = [
  body('role')
    .isIn(['user', 'admin'])
    .withMessage('Role must be either user or admin')
];

// Routes
router.get('/admin/stats', getAdminStats);
router.get('/', getAllUsers);
router.get('/:id', getUser);
router.put('/:id/role', roleValidation, handleValidationErrors, updateUserRole);
router.put('/:id/status', toggleUserStatus);
router.delete('/:id', deleteUser);

module.exports = router;