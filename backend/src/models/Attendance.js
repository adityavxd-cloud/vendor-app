const mongoose = require('mongoose');

// Daily attendance check-in/check-out for field employees.
// One open record per employee per day; location captured only with consent.
const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeProfile', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD (UTC)
    checkInAt: { type: Date, required: true },
    checkOutAt: { type: Date },
    checkInLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    checkOutLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    status: { type: String, enum: ['present', 'half_day', 'absent'], default: 'present' },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
