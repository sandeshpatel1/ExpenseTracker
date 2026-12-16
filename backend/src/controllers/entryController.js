const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const User = require('../models/User');
const Entry = require('../models/Entry');
const Expense = require('../models/Expense');

const TZ = 'Asia/Kolkata';
const dayStart = (ymd) => new Date(`${ymd}T00:00:00+05:30`);
const todayYmd = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const oid = (v) => new mongoose.Types.ObjectId(String(v));
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Who a record is credited to: the center's admin when a superadmin is managing, otherwise the user.
const actorOf = (req) => req.actor || { _id: req.user._id, name: req.user.name };

/** @route POST /api/entries  @access owner, staff (never superadmin) */
const createEntry = asyncHandler(async (req, res) => {
  if (req.user.role === 'superadmin') {
    res.status(403);
    throw new Error('Platform admins cannot record charges');
  }
  const { service, amount, customer, note, mode, clientId } = req.body;
  const amt = Number(amount);
  if (!service || !Number.isFinite(amt) || amt < 0) {
    res.status(400);
    throw new Error('Service and a valid amount are required');
  }
  if (!note || !String(note).trim()) {
    res.status(400);
    throw new Error('Add a note describing what this charge was for');
  }
  if (clientId) {
    const dup = await Entry.findOne({ company: req.user.company, clientId });
    if (dup) return res.json({ success: true, data: dup, duplicate: true });
  }
  const entry = await Entry.create({ company: req.user.company, user: req.user._id, userName: req.user.name, service, amount: amt, customer, note, mode, clientId });
  res.status(201).json({ success: true, data: entry });
});

/** Staff-safe list: only the caller's own entries from today, no totals.
 *  @route GET /api/entries/mine */
const getMyToday = asyncHandler(async (req, res) => {
  const data = await Entry.find({ company: req.user.company, user: req.user._id, voided: false, createdAt: { $gte: dayStart(todayYmd()) } }).sort('-createdAt');
  res.json({ success: true, count: data.length, data });
});

/** @route GET /api/entries?from&to&user&mode&text&voided  @access owner */
const getEntries = asyncHandler(async (req, res) => {
  const { from, to, user, mode, text, voided } = req.query;
  const filter = { company: req.user.company };
  if (voided !== 'true') filter.voided = false;
  if (from || to) {
    filter.createdAt = { ...(from && { $gte: dayStart(from) }), ...(to && { $lt: new Date(dayStart(to).getTime() + 864e5) }) };
  }
  if (user) filter.user = user;
  if (mode) filter.mode = mode;
  if (text) {
    const re = new RegExp(escapeRe(String(text).slice(0, 60)), 'i');
    filter.$or = [{ note: re }, { customer: re }, { service: re }];
  }
  const data = await Entry.find(filter).sort('-createdAt').limit(1000);
  const total = data.filter((e) => !e.voided).reduce((a, e) => a + e.amount, 0);
  res.json({ success: true, count: data.length, total, data });
});

/** Income, expenses and net profit.  @route GET /api/entries/stats  @access owner
 *  2 aggregations (each one index scan, split with $facet) + 3 cheap lookups. */
const getStats = asyncHandler(async (req, res) => {
  const company = oid(req.user.company);
  const start = dayStart(todayYmd());
  const monthStart = dayStart(`${todayYmd().slice(0, 8)}01`);
  const since = new Date(start.getTime() - 13 * 864e5);
  const from = monthStart < since ? monthStart : since; // one scan covers the month AND the last 14 days

  const sum = { total: { $sum: '$amount' }, count: { $sum: 1 } };
  const today = { $match: { createdAt: { $gte: start } } };
  const month = { $match: { createdAt: { $gte: monthStart } } };
  const last14 = { $match: { createdAt: { $gte: since } } };
  const byDay = { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, ...sum } };

  const [[e = {}], [x = {}], anyEntry, anyExpense, staffCount] = await Promise.all([
    Entry.aggregate([
      { $match: { company, voided: false, createdAt: { $gte: from } } },
      {
        $facet: {
          users: [today, { $group: { _id: '$user', name: { $last: '$userName' }, ...sum } }, { $sort: { total: -1 } }],
          modes: [today, { $group: { _id: '$mode', ...sum } }],
          month: [month, { $group: { _id: null, ...sum } }],
          series: [last14, byDay],
        },
      },
    ]),
    Expense.aggregate([
      { $match: { company, isDeleted: { $ne: true }, createdAt: { $gte: from } } },
      {
        $facet: {
          today: [today, { $group: { _id: null, ...sum } }],
          month: [month, { $group: { _id: null, ...sum } }],
          series: [last14, byDay],
        },
      },
    ]),
    Entry.exists({ company, voided: false }),
    Expense.exists({ company, isDeleted: { $ne: true } }),
    User.countDocuments({ company, role: 'staff', isDeleted: { $ne: true } }),
  ]);

  const t = (r) => (r && r[0]) || { total: 0, count: 0 };
  const users = e.users || [];
  const days = {};
  (e.series || []).forEach((d) => (days[d._id] = { _id: d._id, total: d.total, expense: 0 }));
  (x.series || []).forEach((d) => ((days[d._id] = days[d._id] || { _id: d._id, total: 0, expense: 0 }).expense = d.total));

  res.json({
    success: true,
    data: {
      today: {
        total: users.reduce((a, u) => a + u.total, 0),
        count: users.reduce((a, u) => a + u.count, 0),
        users,
        modes: e.modes || [],
        expense: t(x.today),
      },
      month: { ...t(e.month), expense: t(x.month) },
      // The dashboard only uses these to decide whether to show the "getting started" checklist.
      all: { count: anyEntry ? 1 : 0, total: 0, expense: { count: anyExpense ? 1 : 0, total: 0 } },
      series: Object.values(days).sort((a, b) => (a._id < b._id ? -1 : 1)),
      staffCount,
    },
  });
});

/** Superadmin correction: every edit keeps the previous values in editLog.
 *  (editLog is only ever shown to the superadmin, so it names the real person.)
 *  @route PUT /api/entries/:id */
const editEntry = asyncHandler(async (req, res) => {
  const entry = await Entry.findOne({ _id: req.params.id, company: req.user.company });
  if (!entry) {
    res.status(404);
    throw new Error('Entry not found');
  }
  const before = { service: entry.service, amount: entry.amount, customer: entry.customer, note: entry.note, mode: entry.mode };
  const { service, amount, customer, note, mode } = req.body;
  if (amount !== undefined) {
    if (!(Number(amount) >= 0)) {
      res.status(400);
      throw new Error('Invalid amount');
    }
    entry.amount = Number(amount);
  }
  if (service) entry.service = service;
  if (customer !== undefined) entry.customer = customer;
  if (note) entry.note = note;
  if (mode) entry.mode = mode;
  entry.editLog.push({ by: req.user.name, at: new Date(), before });
  await entry.save();
  res.json({ success: true, data: entry });
});

/** @route PATCH /api/entries/:id/void  @access owner (superadmin while managing) */
const voidEntry = asyncHandler(async (req, res) => {
  const reason = String(req.body.reason || '').trim();
  if (!reason) {
    res.status(400);
    throw new Error('A reason is required to void an entry');
  }
  const entry = await Entry.findOne({ _id: req.params.id, company: req.user.company });
  if (!entry || entry.voided) {
    res.status(404);
    throw new Error('Entry not found');
  }
  Object.assign(entry, { voided: true, voidReason: reason, voidedBy: actorOf(req)._id, voidedAt: new Date() });
  await entry.save();
  res.json({ success: true, data: entry });
});

module.exports = { createEntry, getMyToday, getEntries, getStats, voidEntry, editEntry };