const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Company = require('../models/Company');
const generateToken = require('../utils/generateToken');
const { isExpired, settleExpiredSubscriptions } = require('../utils/subscription');

const PHONE_REGEX = /^[+]?[0-9]{10,15}$/;
const URL_REGEX = /^https?:\/\/.+/i;

/**
 * @desc  Login - single shared login page. Company is auto-detected from
 *        the user's own account (user.company), never chosen at login time.
 * @route POST /api/auth/login
 * @access Public
 */
const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400);
    throw new Error('Username and password are required');
  }
  // "name@CODE" signs in to a company; a bare "name" is the platform superadmin.
  const raw = String(username).trim().toLowerCase();
  const at = raw.lastIndexOf('@');
  let filter = { username: raw, role: 'superadmin' };
  if (at > 0) {
    const company = await Company.findOne({ code: raw.slice(at + 1).toUpperCase() }).select('_id');
    filter = { username: raw.slice(0, at), company: company?._id || null, role: { $ne: 'superadmin' } };
  }
  const user = await User.findOne(filter)
    .select('+password')
    .populate('company', 'name code branding isActive subscription settings');

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid username or password');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('Your account has been deactivated. Contact your center admin.');
  }

  if (user.company) {
    if (!user.company.isActive) {
      res.status(403);
      throw new Error('Your center account is currently inactive. Contact support.');
    }

    // Settle a subscription that quietly passed its validTill since the
    // last time anyone touched it, then block login if it's expired.
    if (isExpired(user.company)) {
      await settleExpiredSubscriptions({ _id: user.company._id });
      res.status(402);
      throw new Error(
        "Your center's subscription has expired. Please contact your platform admin to renew."
      );
    }
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      company: user.company
        ? {
            id: user.company._id,
            name: user.company.name,
            code: user.company.code,
            branding: user.company.branding, // dynamic logo/colors picked up immediately on login
            subscription: user.company.subscription,
            settings: user.company.settings,
          }
        : null,
    },
  });
});

/**
 * @desc  Current logged-in user (used on app load to restore session)
 * @route GET /api/auth/me
 * @access Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    'company',
    'name code branding isActive settings subscription'
  );
  res.json({ success: true, user });
});

/**
 * @desc  Update the LOGGED-IN user's own basic profile (name, phone, avatar).
 *        Name and phone are mandatory and validated; avatarUrl, if provided,
 *        must look like a real URL. Optionally change password in the same
 *        call by also sending currentPassword + newPassword.
 * @route PUT /api/auth/me
 * @access Private
 */
const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, avatarUrl, currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (name !== undefined) {
    if (!name.trim()) {
      res.status(400);
      throw new Error('Name is required');
    }
    user.name = name.trim();
  }

  if (phone !== undefined) {
    if (!phone.trim()) {
      res.status(400);
      throw new Error('Phone number is required');
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      res.status(400);
      throw new Error('Enter a valid phone number');
    }
    user.phone = phone.trim();
  }

  if (avatarUrl !== undefined) {
    const trimmed = avatarUrl.trim();
    const isHttpUrl = URL_REGEX.test(trimmed);
    const isDataImage = /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(trimmed);

    if (trimmed && !isHttpUrl && !isDataImage) {
      res.status(400);
      throw new Error('Avatar must be a valid http(s) link or an uploaded image');
    }
    // Base64 data URLs can get large — cap around ~2MB of encoded data so a
    // single avatar can't bloat the User document unreasonably.
    if (isDataImage && trimmed.length > 2_000_000) {
      res.status(400);
      throw new Error('Uploaded image is too large — please choose a smaller photo');
    }
    user.avatarUrl = trimmed;
  }

  if (newPassword) {
    if (!currentPassword) {
      res.status(400);
      throw new Error('Enter your current password to set a new one');
    }
    const matches = await user.matchPassword(currentPassword);
    if (!matches) {
      res.status(401);
      throw new Error('Current password is incorrect');
    }
    if (newPassword.length < 6) {
      res.status(400);
      throw new Error('New password must be at least 6 characters');
    }
    user.password = newPassword; // re-hashed by the pre-save hook
  }

  await user.save();

  const populated = await User.findById(user._id).populate(
    'company',
    'name code branding isActive settings subscription'
  );

  res.json({
    success: true,
    user: {
      id: populated._id,
      name: populated.name,
      username: populated.username,
      email: populated.email,
      phone: populated.phone,
      role: populated.role,
      avatarUrl: populated.avatarUrl,
      isActive: populated.isActive,
      createdAt: populated.createdAt,
      lastLoginAt: populated.lastLoginAt,
      company: populated.company
        ? {
            id: populated.company._id,
            name: populated.company.name,
            code: populated.company.code,
            branding: populated.company.branding,
            subscription: populated.company.subscription,
            settings: populated.company.settings,
          }
        : null,
    },
  });
});

module.exports = { login, getMe, updateMe };