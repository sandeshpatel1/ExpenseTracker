const express = require('express');
const { createExpense, getExpenses, deleteExpense } = require('../controllers/expenseController');
const { protect, authorize, requireCompanyScope } = require('../middleware/auth');

const router = express.Router();
router.use(protect, requireCompanyScope, authorize('owner')); // staff never touch expenses

router.route('/').get(getExpenses).post(createExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
