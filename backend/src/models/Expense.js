const mongoose = require('mongoose');

const CATEGORIES = ['Rent', 'Electricity', 'Internet', 'Paper & Ink', 'Salary', 'Tea & Snacks', 'Repairs', 'Recharge', 'Other'];

/** A shop expense (money going out). Soft-deleted only: rows are never removed from the database. */
const expenseSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, trim: true },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    amount: { type: Number, required: true, min: 0, max: 10000000 },
    note: { type: String, trim: true, maxlength: 300 },
    mode: { type: String, enum: ['cash', 'upi', 'card'], default: 'cash' },
    clientId: { type: String }, // set by the browser so a double-tap can never save twice
    isDeleted: { type: Boolean, default: false },
    deletedAt: Date,
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    deleteReason: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);
expenseSchema.index({ company: 1, createdAt: -1 });
expenseSchema.index({ company: 1, isDeleted: 1, createdAt: -1 });
expenseSchema.index({ company: 1, clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } });

const Expense = mongoose.model('Expense', expenseSchema);
Expense.CATEGORIES = CATEGORIES;
module.exports = Expense;
