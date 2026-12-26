const mongoose = require('mongoose');

// KYC / compliance documents uploaded by the employee. Files live under
// backend/uploads/ and are served only via authenticated routes — never as
// public URLs.
const employeeDocumentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // aadhaar_front | aadhaar_back | pan | pcc | medical | license | passport | other
    type: { type: String, required: true, enum: ['aadhaar_front', 'aadhaar_back', 'pan', 'pcc', 'medical', 'license', 'passport', 'other'] },
    label: { type: String, trim: true, maxlength: 120 },
    fileName: { type: String, required: true },
    originalName: { type: String, trim: true, maxlength: 200 },
    mimeType: { type: String, maxlength: 100 },
    sizeBytes: { type: Number },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewNote: { type: String, maxlength: 1000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    // Sensitive documents (aadhaar/pan/passport) flagged for restricted access.
    sensitive: { type: Boolean, default: false },
  },
  { timestamps: true },
);

employeeDocumentSchema.index({ employee: 1, type: 1 });

module.exports = mongoose.model('EmployeeDocument', employeeDocumentSchema);
