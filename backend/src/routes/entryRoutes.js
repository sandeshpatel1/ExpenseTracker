const express = require('express');
const { createEntry, getMyToday, getEntries, getStats, voidEntry, editEntry } = require('../controllers/entryController');
const { protect, authorize, requireCompanyScope } = require('../middleware/auth');

const router = express.Router();

router.use(protect, requireCompanyScope);

router.post('/', authorize('owner', 'staff'), createEntry);
router.get('/mine', getMyToday); // staff-safe: own entries only, no totals
// Everything below exposes totals / other people's entries: admin only.
router.get('/', authorize('owner'), getEntries);
router.get('/stats', authorize('owner'), getStats);
router.put('/:id', authorize('superadmin'), editEntry); // corrections: superadmin only
router.patch('/:id/void', authorize('owner'), voidEntry);

module.exports = router;
