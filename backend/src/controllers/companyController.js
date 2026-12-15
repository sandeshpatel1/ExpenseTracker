const asyncHandler = require('express-async-handler');
const Company = require('../models/Company');
const User = require('../models/User');
const Entry = require('../models/Entry');
const { settleExpiredSubscriptions } = require('../utils/subscription');

const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const IMG_RE = /^(https?:\/\/.+|data:image\/(png|jpe?g|gif|webp);base64,)/i;
const bad = (res, msg, code = 400) => {
  res.status(code);
  throw new Error(msg);
};

/** @route GET /api/companies  @access superadmin */
const getCompanies = asyncHandler(async (req, res) => {
  await settleExpiredSubscriptions();
  const [companies, counts] = await Promise.all([
    Company.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 }).lean(),
    User.aggregate([{ $match: { company: { $ne: null } } }, { $group: { _id: '$company', n: { $sum: 1 } } }]),
  ]);
  const data = companies.map((c) => ({ ...c, userCount: counts.find((x) => String(x._id) === String(c._id))?.n || 0 }));
  res.json({ success: true, count: data.length, data });
});

/** Onboard a center, optionally with its first admin login in one step.
 *  @route POST /api/companies  @access superadmin */
const createCompany = asyncHandler(async (req, res) => {
  const { name, code, contact, ownerName, ownerUsername, ownerPassword, ownerPhone } = req.body;
  if (!name || !code) bad(res, 'Name and code are required');
  if (await Company.findOne({ code: String(code).toUpperCase() })) bad(res, 'This company code is already taken', 409);
  const wantsOwner = ownerName || ownerUsername || ownerPassword;
  if (wantsOwner && (!ownerName || !USERNAME_RE.test(String(ownerUsername || '').toLowerCase()) || String(ownerPassword || '').length < 6)) {
    bad(res, 'Admin needs a name, a username (3-30 chars, no @) and a 6+ character password');
  }
  const company = await Company.create({ name, code, contact });
  let owner;
  if (wantsOwner) owner = await User.create({ company: company._id, name: ownerName, username: ownerUsername, password: ownerPassword, phone: ownerPhone, role: 'owner' });
  res.status(201).json({ success: true, data: company, owner: owner && { id: owner._id, name: owner.name, username: `${owner.username}@${company.code.toLowerCase()}` } });
});

/** @route GET /api/companies/:id  @access superadmin or that company's own users */
const getCompanyById = asyncHandler(async (req, res) => {
  if (req.user.role !== 'superadmin' && String(req.user.company) !== req.params.id) bad(res, 'You can only view your own company', 403);
  const company = await Company.findById(req.params.id);
  if (!company) bad(res, 'Company not found', 404);
  res.json({ success: true, data: company });
});

/** @route PUT /api/companies/:id  @access superadmin, or that company's owner (owner cannot rename) */
const updateCompany = asyncHandler(async (req, res) => {
  if (req.user.role !== 'superadmin' && String(req.user.company) !== req.params.id) bad(res, 'You can only update your own company', 403);
  const company = await Company.findById(req.params.id);
  if (!company) bad(res, 'Company not found', 404);
  const { name, contact, branding, services } = req.body;
  if (name && req.user.role === 'superadmin') company.name = String(name).trim();
  if (contact) ['email', 'phone', 'address', 'city', 'state'].forEach((k) => contact[k] !== undefined && (company.contact[k] = contact[k]));
  if (branding) {
    if (branding.primaryColor !== undefined) {
      if (!COLOR_RE.test(branding.primaryColor)) bad(res, 'Brand colour must look like #0A84FF');
      company.branding.primaryColor = branding.primaryColor;
    }
    if (branding.logoUrl !== undefined) {
      if (branding.logoUrl && (!IMG_RE.test(branding.logoUrl) || branding.logoUrl.length > 2_000_000)) bad(res, 'Logo must be an image under ~2MB');
      company.branding.logoUrl = branding.logoUrl;
    }
    if (branding.tagline !== undefined) company.branding.tagline = String(branding.tagline).slice(0, 140);
  }
  if (services) {
    if (!Array.isArray(services) || services.length > 40 || services.some((s) => !s.name?.trim() || !(Number(s.price) >= 0))) bad(res, 'Each service needs a name and a price of 0 or more');
    company.settings.services = services.map((s) => ({ name: s.name.trim(), price: Number(s.price) }));
  }
  await company.save();
  res.json({ success: true, data: company });
});

/** @route PATCH /api/companies/:id/status  @access superadmin */
const setCompanyStatus = asyncHandler(async (req, res) => {
  const company = await Company.findByIdAndUpdate(req.params.id, { isActive: !!req.body.isActive }, { new: true });
  if (!company) bad(res, 'Company not found', 404);
  res.json({ success: true, data: company });
});

/** @route PUT /api/companies/:id/subscription  @access superadmin */
const updateSubscription = asyncHandler(async (req, res) => {
  const { plan, validTill } = req.body;
  if (!['trial', 'basic', 'pro', 'enterprise'].includes(plan) || (plan !== 'trial' && !validTill)) bad(res, 'Choose a plan, and a valid-till date for paid plans');
  const company = await Company.findByIdAndUpdate(req.params.id, { subscription: { plan, validTill: validTill || undefined, status: 'active' } }, { new: true });
  if (!company) bad(res, 'Company not found', 404);
  res.json({ success: true, data: company });
});

/** Soft delete a whole center: staff are locked out, every record is kept.  @route DELETE /api/companies/:id */
const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findByIdAndUpdate(req.params.id, { isDeleted: true, isActive: false, deletedAt: new Date(), deletedBy: req.user._id }, { new: true });
  if (!company) bad(res, 'Company not found', 404);
  res.json({ success: true });
});

/** @route GET /api/companies/expiring?days=7  @access superadmin */
const getExpiringCompanies = asyncHandler(async (req, res) => {
  await settleExpiredSubscriptions();
  const days = Number(req.query.days) || 7;
  const [expired, expiringSoon] = await Promise.all([
    Company.find({ 'subscription.status': 'expired' }).sort({ 'subscription.validTill': 1 }),
    Company.find({ 'subscription.validTill': { $gte: new Date(), $lte: new Date(Date.now() + days * 864e5) } }).sort({ 'subscription.validTill': 1 }),
  ]);
  res.json({ success: true, data: { expired, expiringSoon } });
});

/** @route GET /api/companies/platform-stats  @access superadmin */
const getPlatformStats = asyncHandler(async (req, res) => {
  await settleExpiredSubscriptions();
  const todayStart = new Date(`${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}T00:00:00+05:30`);
  const [totalCompanies, activeCompanies, totalUsers, today, expiredSubscriptions, expiringSoonSubscriptions] = await Promise.all([
    Company.countDocuments({ isDeleted: { $ne: true } }),
    Company.countDocuments({ isActive: true, isDeleted: { $ne: true } }),
    User.countDocuments({ role: { $ne: 'superadmin' }, isDeleted: { $ne: true } }),
    Entry.aggregate([{ $match: { voided: false, createdAt: { $gte: todayStart } } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Company.countDocuments({ 'subscription.status': 'expired' }),
    Company.countDocuments({ 'subscription.validTill': { $gte: new Date(), $lte: new Date(Date.now() + 7 * 864e5) } }),
  ]);
  res.json({ success: true, data: { expiredSubscriptions, expiringSoonSubscriptions, totalCompanies, activeCompanies, inactiveCompanies: totalCompanies - activeCompanies, totalUsers, collectedToday: today[0]?.total || 0, entriesToday: today[0]?.count || 0 } });
});

module.exports = { getCompanies, createCompany, getCompanyById, updateCompany, setCompanyStatus, updateSubscription, deleteCompany, getExpiringCompanies, getPlatformStats };
