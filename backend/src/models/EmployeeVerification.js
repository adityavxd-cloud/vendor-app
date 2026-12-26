const mongoose = require('mongoose');

// Tracks verification state for mandatory documents (PCC, medical) and any
// other compliance checks. An employee profile cannot be activated until all
// required verification types are approved.
const employeeVerificationSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // pcc | medical | aadhaar | pan | license | passport | background
    type: { type: String, required: true, enum: ['pcc', 'medical', 'aadhaar', 'pan', 'license', 'passport', 'background'] },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeDocument' },
    reviewNote: { type: String, maxlength: 1000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

employeeVerificationSchema.index({ employee: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('EmployeeVerification', employeeVerificationSchema);
