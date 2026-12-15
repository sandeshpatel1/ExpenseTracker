const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Company = require('../models/Company');

const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
// Superadmin can touch any company's users; an admin only their own. Superadmins are never editable here.
const scope = (req, id) => ({ ...(id && { _id: id }), isDeleted: { $ne: true }, role: { $ne: 'superadmin' }, ...(req.user.role === 'superadmin' ? {} : { company: req.user.company }) });

/** @route GET /api/users?company&role  @access owner, superadmin */
const getUsers = asyncHandler(async (req, res) => {
  const filter = scope(req);
  if (req.user.role === 'superadmin') {
    delete filter.role;
    if (req.query.company) filter.company = req.query.company;
    if (req.query.role) filter.role = req.query.role;
  }
  const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).populate('company', 'name code');
  res.json({ success: true, count: users.length, data: users });
});

/** @route POST /api/users  @access owner (own company), superadmin (any: pass `company`) */
const createUser = asyncHandler(async (req, res) => {
  const { name, username, password, phone, role, company } = req.body;
  if (!['owner', 'staff'].includes(role)) {
    res.status(400);
    throw new Error('Role must be Admin or Staff');
  }
  const uname = String(username || '').trim().toLowerCase();
  if (!USERNAME_RE.test(uname)) {
    res.status(400);
    throw new Error('Username: 3-30 letters, numbers, dot, dash or underscore (no @)');
  }
  let companyId = req.user.company;
  if (req.user.role === 'superadmin') {
    const doc = company && (await Company.findById(company));
    if (!doc) {
      res.status(404);
      throw new Error('Choose a company for this login');
    }
    companyId = doc._id;
  }
  const user = await User.create({ company: companyId, name, username: uname, password, phone, role });
  res.status(201).json({ success: true, data: { id: user._id, name: user.name, username: user.username, role: user.role, company: companyId } });
});

/** @route PUT /api/users/:id  @access owner, superadmin - name, phone, role, isActive, password reset */
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findOne(scope(req, req.params.id)).select('+password');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  const { name, phone, role, isActive, password } = req.body;
  if (String(user._id) === String(req.user._id) && (isActive === false || (role && role !== user.role))) {
    res.status(400);
    throw new Error('You cannot deactivate or demote your own account');
  }
  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = phone;
  if (role !== undefined) {
    if (!['owner', 'staff'].includes(role)) {
      res.status(400);
      throw new Error('Role must be Admin or Staff');
    }
    user.role = role;
  }
  if (isActive !== undefined) user.isActive = !!isActive;
  if (password) {
    if (password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters');
    }
    user.password = password; // re-hashed by the pre-save hook
  }
  await user.save();
  res.json({ success: true, data: { id: user._id, name: user.name, username: user.username, role: user.role, isActive: user.isActive } });
});

/** @route DELETE /api/users/:id  @access owner, superadmin (past entries keep the name via Entry.userName) */
const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error('You cannot delete your own account');
  }
  const user = await User.findOne(scope(req, req.params.id));
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  // Soft delete: login is blocked, history stays, superadmin can restore from the Recycle Bin.
  Object.assign(user, { isDeleted: true, isActive: false, deletedAt: new Date(), deletedBy: req.user._id });
  await user.save();
  res.json({ success: true });
});

module.exports = { getUsers, createUser, updateUser, deleteUser };
