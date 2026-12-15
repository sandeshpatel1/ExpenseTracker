const express = require('express');
const c = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Literal paths first so they are never mistaken for an :id
router.get('/expiring', protect, authorize('superadmin'), c.getExpiringCompanies);
router.get('/platform-stats', protect, authorize('superadmin'), c.getPlatformStats);

// Company Master list/create - platform superadmin only
router.get('/', protect, authorize('superadmin'), c.getCompanies);
router.post('/', protect, authorize('superadmin'), c.createCompany);

// Read/update one company - superadmin OR that company's own owner (re-checked in the controller)
router.get('/:id', protect, c.getCompanyById);
router.put('/:id', protect, authorize('superadmin', 'owner'), c.updateCompany);
router.delete('/:id', protect, authorize('superadmin'), c.deleteCompany); // soft delete
router.patch('/:id/status', protect, authorize('superadmin'), c.setCompanyStatus);
router.put('/:id/subscription', protect, authorize('superadmin'), c.updateSubscription);

module.exports = router;
