const mongoose = require('mongoose');

// Admin-managed extra questionnaire question, rendered inside an A–K section
// of the employee onboarding flow. Answers are stored on the employee profile
// under `customAnswers` keyed by question id.
const questionSchema = new mongoose.Schema(
  {
    section: { type: String, enum: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'], required: true, index: true },
    textEn: { type: String, required: true, trim: true, maxlength: 500 },
    textHi: { type: String, trim: true, maxlength: 500, default: '' },
    type: { type: String, enum: ['text', 'multiline', 'number', 'choice'], default: 'text' },
    options: [{ type: String, trim: true, maxlength: 120 }], // for type=choice
    mandatory: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Question', questionSchema);
