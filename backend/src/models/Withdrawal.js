const mongoose = require('mongoose');

// Payout/withdrawal requests. Business rule: max 2 withdrawals per 7 days.
const withdrawalSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    upiId: { type: String, trim: true, lowercase: true, maxlength: 100 },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'paid'], default: 'pending', index: true },
    note: { type: String, trim: true, maxlength: 500 }, // admin note / rejection reason
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
