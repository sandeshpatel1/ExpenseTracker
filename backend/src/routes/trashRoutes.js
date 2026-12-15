const express = require('express');
const { getTrash, restore } = require('../controllers/trashController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect, authorize('superadmin'));
router.get('/', getTrash);
router.post('/:type/:id/restore', restore);

module.exports = router;
