const mongoose = require('mongoose');

/**
 * Entry = one amount a staff member collected from a customer. Entries are
 * never edited or deleted - an admin can only VOID one (with a reason), so
 * the day's total can always be reconciled against what staff recorded.
 */
const entrySchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, trim: true }, // denormalized: reports still read right if the login is removed
    service: { type: String, required: true, trim: true, maxlength: 80 },
    amount: { type: Number, required: true, min: 0, max: 10000000 },
    customer: { type: String, trim: true, maxlength: 80 },
    note: { type: String, required: [true, 'A note is required'], trim: true, maxlength: 300 },
    mode: { type: String, enum: ['cash', 'upi', 'card'], default: 'cash' },
    clientId: { type: String }, // browser-generated: a double-tap can never save twice
    editLog: [{ _id: false, by: String, at: Date, before: Object }], // superadmin corrections, fully traceable
    voided: { type: Boolean, default: false },
    voidReason: { type: String, trim: true, maxlength: 200 },
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    voidedAt: { type: Date },
  },
  { timestamps: true }
);

entrySchema.index({ company: 1, createdAt: -1 });
entrySchema.index({ company: 1, voided: 1, createdAt: -1 });
entrySchema.index({ company: 1, user: 1, createdAt: -1 });
entrySchema.index({ company: 1, clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } });

module.exports = mongoose.model('Entry', entrySchema);
