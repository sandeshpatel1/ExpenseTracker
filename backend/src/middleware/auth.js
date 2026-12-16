const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Company = require('../models/Company');

/**
 * protect: verifies the JWT, loads the user, and attaches req.user.
 * req.user.company (an ObjectId or null for superadmin) is THE tenant scope
 * every controller must filter by.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized, no token provided');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user || !user.isActive) {
      res.status(401);
      throw new Error('User not found or deactivated');
    }

    req.user = user; // includes .company, .role, .branchAccess
    next();
  } catch (err) {
    res.status(401);
    throw new Error('Not authorized, token invalid or expired');
  }
});

/**
 * authorize(...roles): route-level RBAC guard.
 * Superadmin ALWAYS passes this check, regardless of which roles are listed.
 */
const authorize = (...roles) => (req, res, next) => {
  if (req.user?.role === 'superadmin') return next();
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    throw new Error(`Role '${req.user?.role}' is not permitted to perform this action`);
  }
  next();
};

/**
 * requireCompanyScope: resolves which company a request should be scoped to
 * and sets two things for the rest of the request:
 *
 *  - req.user.company : the resolved company id (controllers filter by this)
 *  - req.actor        : { _id, name } = who the RECORDS should be credited to.
 *      * normal users          -> themselves
 *      * superadmin managing a center -> that center's admin (owner), so the
 *        superadmin's name never appears on expenses, voids, etc. The real
 *        superadmin is still captured by auditLogger (req.user) and is only
 *        visible in the superadmin Audit Log.
 */
const requireCompanyScope = asyncHandler(async (req, res, next) => {
  const requestedCompanyId = req.query.company || req.headers['x-company-id'];

  if (req.user.role === 'superadmin') {
    if (!requestedCompanyId) {
      res.status(400);
      throw new Error('Select a center to manage first (missing company scope)');
    }
    // Superadmin intentionally exempt from the active check below -
    // they need access to a deactivated center in order to reactivate it.
    const [company, owner] = await Promise.all([
      Company.findById(requestedCompanyId).select('name'),
      User.findOne({
        company: requestedCompanyId,
        role: 'owner',
        isActive: true,
        isDeleted: { $ne: true },
      })
        .sort('createdAt')
        .select('name'),
    ]);

    req.impersonatedCompanyName = company?.name; // used by the audit log
    // Credit records to the center's admin. If the center has no admin yet,
    // use a neutral label (never the superadmin's own name).
    req.actor = owner
      ? { _id: owner._id, name: owner.name }
      : { _id: req.user._id, name: company?.name ? `${company.name} Admin` : 'Admin' };

    req.user.company = requestedCompanyId;
    req.isSuperadminActingAs = true;
    return next();
  }

  let targetCompanyId = req.user.company;

  if (requestedCompanyId && String(requestedCompanyId) !== String(req.user.company)) {
    if (req.user.role !== 'owner') {
      res.status(403);
      throw new Error('Only center owners can switch between branches');
    }
    const hasAccess = (req.user.branchAccess || []).some(
      (id) => String(id) === String(requestedCompanyId)
    );
    if (!hasAccess) {
      res.status(403);
      throw new Error('You do not have access to that branch');
    }
    targetCompanyId = requestedCompanyId;
    req.isOwnerActingAsBranch = true;
  }

  if (!targetCompanyId) {
    res.status(403);
    throw new Error('This action requires an account scoped to a company');
  }

  // Checked on every request, covering the home company AND every linked branch.
  const company = await Company.findById(targetCompanyId).select('isActive name');
  if (!company || !company.isActive) {
    res.status(403);
    throw new Error(
      `${company?.name || 'This center'} has been deactivated. Contact your platform admin.`
    );
  }

  req.user.company = targetCompanyId;
  req.actor = { _id: req.user._id, name: req.user.name };
  next();
});

module.exports = { protect, authorize, requireCompanyScope };