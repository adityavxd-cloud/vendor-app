const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorProfile', required: true, index: true },
    bookingRef: { type: String, required: true, unique: true },
    customerName: { type: String, required: true, trim: true },
    serviceId: { type: String, required: true },
    serviceName: { type: String, required: true },
    scheduledAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'accepted', 'completed', 'cancelled'], default: 'pending', index: true },
    amount: { type: Number, required: true, min: 0 },
    address: { type: String, default: '' },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Booking', bookingSchema);
