const asyncHandler = require('express-async-handler');
const Company = require('../models/Company');
const User = require('../models/User');
const Entry = require('../models/Entry');
const Expense = require('../models/Expense');

/** Recycle Bin: everything that was soft-deleted or voided, across all companies.  @route GET /api/trash */
const getTrash = asyncHandler(async (req, res) => {
  const [companies, users, entries, expenses] = await Promise.all([
    Company.find({ isDeleted: true }).sort('-deletedAt').limit(200).lean(),
    User.find({ isDeleted: true }).select('-password').populate('company', 'name code').sort('-deletedAt').limit(200).lean(),
    Entry.find({ voided: true }).populate('company', 'name').sort('-voidedAt').limit(200).lean(),
    Expense.find({ isDeleted: true }).populate('company', 'name').sort('-deletedAt').limit(200).lean(),
  ]);
  res.json({ success: true, data: { companies, users, entries, expenses } });
});

/** @route POST /api/trash/:type/:id/restore */
const restore = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const undo = {
    companies: [Company, { isDeleted: false, isActive: true }, ['deletedAt', 'deletedBy']],
    users: [User, { isDeleted: false, isActive: true }, ['deletedAt', 'deletedBy']],
    entries: [Entry, { voided: false }, ['voidReason', 'voidedBy', 'voidedAt']],
    expenses: [Expense, { isDeleted: false }, ['deletedAt', 'deletedBy', 'deleteReason']],
  }[type];
  if (!undo) {
    res.status(400);
    throw new Error('Unknown item type');
  }
  const [Model, set, unset] = undo;
  const doc = await Model.findByIdAndUpdate(id, { $set: set, $unset: Object.fromEntries(unset.map((k) => [k, 1])) }, { new: true });
  if (!doc) {
    res.status(404);
    throw new Error('Item not found');
  }
  res.json({ success: true });
});

module.exports = { getTrash, restore };
