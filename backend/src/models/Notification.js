const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['training_assigned', 'training_completed', 'profile_status', 'document_review', 'submission', 'announcement', 'general'], default: 'general', index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    titleHi: { type: String, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    bodyHi: { type: String, trim: true, maxlength: 1000 },
    link: { type: String, trim: true, maxlength: 200 }, // e.g. /employee-training-detail?id=xxx
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);
notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
