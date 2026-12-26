const mongoose = require('mongoose');

// Voice answers recorded by the employee, linked to a profile field/question.
// Original audio is stored on disk (uploads/) and served only to the owning
// employee and admins via authenticated file routes.
const audioResponseSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // e.g. sectionF.clientIntro, sectionG.foodPreferences
    questionId: { type: String, required: true, trim: true, maxlength: 120 },
    section: { type: String, required: true, trim: true, maxlength: 20 },
    fileName: { type: String, required: true },
    originalName: { type: String, trim: true, maxlength: 200 },
    mimeType: { type: String, maxlength: 100 },
    sizeBytes: { type: Number },
    durationSec: { type: Number, min: 0 },
    transcript: { type: String, trim: true, maxlength: 4000 }, // voice-to-text result if provided
    consentGiven: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: true },
);

audioResponseSchema.index({ employee: 1, questionId: 1 });

module.exports = mongoose.model('AudioResponse', audioResponseSchema);
