const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, trim: true, maxlength: 60, default: 'other' },
    price: { type: Number, min: 0, default: 0 },
    arrivalOptions: { type: [Number], default: [5, 10, 20, 25] },
    ratingAvg: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Service', serviceSchema);
