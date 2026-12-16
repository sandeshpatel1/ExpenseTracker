const asyncHandler = require('express-async-handler');
const Expense = require('../models/Expense');

const dayStart = (ymd) => new Date(`${ymd}T00:00:00+05:30`);
const todayYmd = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// Who the record is credited to: the center's admin when a superadmin is managing, otherwise the user.
const actorOf = (req) => req.actor || { _id: req.user._id, name: req.user.name };

/** @route POST /api/expenses  @access owner (superadmin while managing) */
const createExpense = asyncHandler(async (req, res) => {
  const { category, amount, note, mode, clientId } = req.body;
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) {
    res.status(400);
    throw new Error('Enter a valid expense amount');
  }
  if (clientId) {
    const dup = await Expense.findOne({ company: req.user.company, clientId });
    if (dup) return res.json({ success: true, data: dup, duplicate: true });
  }
  const actor = actorOf(req);
  const data = await Expense.create({
    company: req.user.company,
    user: actor._id,
    userName: actor.name,
    category: Expense.CATEGORIES.includes(category) ? category : 'Other',
    amount: amt,
    note,
    mode,
    clientId,
  });
  res.status(201).json({ success: true, data });
});

/** @route GET /api/expenses?from&to&category  (defaults to today) */
const getExpenses = asyncHandler(async (req, res) => {
  const { from = todayYmd(), to = todayYmd(), category } = req.query;
  const filter = { company: req.user.company, isDeleted: { $ne: true }, createdAt: { $gte: dayStart(from), $lt: new Date(dayStart(to).getTime() + 864e5) } };
  if (category) filter.category = category;
  const data = await Expense.find(filter).sort('-createdAt').limit(500);
  res.json({ success: true, count: data.length, total: data.reduce((a, e) => a + e.amount, 0), data });
});

/** Soft delete - the row stays in the database and can be restored from the Recycle Bin.
 *  @route DELETE /api/expenses/:id */
const deleteExpense = asyncHandler(async (req, res) => {
  const e = await Expense.findOne({ _id: req.params.id, company: req.user.company, isDeleted: { $ne: true } });
  if (!e) {
    res.status(404);
    throw new Error('Expense not found');
  }
  Object.assign(e, { isDeleted: true, deletedAt: new Date(), deletedBy: actorOf(req)._id, deleteReason: String(req.body?.reason || '').slice(0, 200) });
  await e.save();
  res.json({ success: true });
});

module.exports = { createExpense, getExpenses, deleteExpense };