const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema(
  {
    identifier: { type: String, required: true, index: true }, // mobile or email
    channel: { type: String, enum: ['sms', 'email'], required: true },
    purpose: { type: String, enum: ['login', 'signup'], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

otpSchema.index({ identifier: 1, purpose: 1, createdAt: -1 });

module.exports = mongoose.model('OtpToken', otpSchema);
