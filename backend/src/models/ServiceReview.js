const mongoose = require('mongoose');

// Customer/staff review of a service catalog item.
const serviceReviewSchema = new mongoose.Schema(
  {
    service: { type: String, required: true, index: true }, // Service.id
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);

serviceReviewSchema.index({ service: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ServiceReview', serviceReviewSchema);
