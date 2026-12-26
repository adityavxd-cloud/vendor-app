const mongoose = require('mongoose');

// Portfolio media: profile photo, live selfie, introductory video.
const employeeMediaSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // photo | selfie | intro_video | short_dress | long_dress | bold_look | attractive_look | elegant_look | natural_look
    type: { type: String, required: true, enum: ['photo', 'selfie', 'intro_video', 'short_dress', 'long_dress', 'bold_look', 'attractive_look', 'elegant_look', 'natural_look'] },
    fileName: { type: String, required: true },
    originalName: { type: String, trim: true, maxlength: 200 },
    mimeType: { type: String, maxlength: 100 },
    sizeBytes: { type: Number },
    durationSec: { type: Number, min: 0 }, // video duration validation
    visibleToClient: { type: Boolean, default: false }, // employee-controlled visibility + consent
    // Profile privacy: private (default) | all_users | vip_clients — enforced server-side.
    visibility: { type: String, enum: ['private', 'all_users', 'vip_clients'], default: 'private' },
    consentGiven: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewNote: { type: String, maxlength: 1000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model('EmployeeMedia', employeeMediaSchema);
