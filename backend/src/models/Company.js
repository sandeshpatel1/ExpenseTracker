const mongoose = require('mongoose');

/**
 * Company = a tenant (one cyber center business). Every other collection
 * (User, Entry) carries a `company` field and every query is scoped by
 * req.user.company (see middleware/auth.js requireCompanyScope).
 */
const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Company name is required'], trim: true, maxlength: 120 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, minlength: 3, maxlength: 12, match: [/^[A-Z0-9]+$/, 'Code: letters and numbers only'] },
    branding: {
      logoUrl: { type: String, default: '' },
      primaryColor: { type: String, default: '#0A84FF' },
      accentColor: { type: String, default: '#1D1D1F' },
      tagline: { type: String, default: '', maxlength: 140 },
    },
    contact: {
      email: { type: String, trim: true, lowercase: true },
      phone: { type: String, trim: true },
      address: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
    },
    settings: {
      currency: { type: String, default: 'INR' },
      timezone: { type: String, default: 'Asia/Kolkata' },
      // Price list staff pick from when recording a charge (amount stays editable)
      services: {
        type: [{ _id: false, name: { type: String, trim: true, maxlength: 80 }, price: { type: Number, min: 0, default: 0 } }],
        default: [
          { name: 'Aadhaar Enrollment', price: 0 },
          { name: 'Aadhaar Update', price: 50 },
          { name: 'Printout', price: 10 },
          { name: 'Online Form', price: 100 },
        ],
      },
    },
    isActive: { type: Boolean, default: true },
    subscription: {
      plan: { type: String, enum: ['trial', 'basic', 'pro', 'enterprise'], default: 'trial' },
      validTill: { type: Date },
      status: { type: String, enum: ['active', 'expired'], default: 'active' },
    },
  },
  { timestamps: true }
);

companySchema.add({ isDeleted: { type: Boolean, default: false }, deletedAt: Date, deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } }); // soft delete

module.exports = mongoose.model('Company', companySchema);
