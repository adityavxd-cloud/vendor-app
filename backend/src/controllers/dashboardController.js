const Booking = require('../models/Booking');
const VendorProfile = require('../models/VendorProfile');
const Service = require('../models/Service');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');
const { serializeVendor } = require('./vendorController');
const { calculateProfileCompletion } = require('../utils/profileCompletion');

async function getVendorProfile(userId) {
  let profile = await VendorProfile.findOne({ user: userId });
  if (!profile) profile = await VendorProfile.create({ user: userId });
  return profile;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function serializeBooking(booking) {
  const scheduled = booking.scheduledAt ? new Date(booking.scheduledAt) : new Date();
  return {
    id: booking.bookingRef || booking._id.toString(),
    customerName: booking.customerName,
    service: booking.serviceName,
    serviceId: booking.serviceId,
    date: formatDate(scheduled),
    time: formatTime(scheduled),
    scheduledAt: scheduled.toISOString(),
    status: booking.status,
    amount: booking.amount,
    address: booking.address || '',
    isNew: booking.status === 'pending' && Date.now() - scheduled.getTime() < 24 * 3600 * 1000,
  };
}

const getSummary = asyncHandler(async (req, res) => {
  const profile = await getVendorProfile(req.user._id);
  const [bookings, services] = await Promise.all([
    Booking.find({ vendor: profile._id }).sort({ scheduledAt: -1 }).limit(50).lean(),
    Service.find({ id: { $in: profile.services || [] }, isActive: true }).select('id name').lean(),
  ]);

  const stats = bookings.reduce(
    (acc, b) => {
      acc.total += 1;
      if (['pending', 'accepted', 'completed', 'cancelled'].includes(b.status)) {
        acc[b.status] += 1;
      }
      if (b.status === 'completed') acc.earnings += b.amount;
      return acc;
    },
    { total: 0, pending: 0, accepted: 0, completed: 0, cancelled: 0, earnings: 0 },
  );

  const transactions = bookings
    .filter((b) => b.status === 'completed')
    .map((b) => ({
      id: `TXN-${(b.bookingRef || b._id.toString()).replace(/\D/g, '') || b._id.toString().slice(-6)}`,
      title: `${b.serviceName} booking`,
      date: formatDate(b.scheduledAt),
      amount: b.amount,
      type: 'credit',
    }));

  return sendSuccess(res, {
    profile: serializeVendor(profile, req),
    profileCompletion: calculateProfileCompletion(profile.toObject()),
    services: services.map((s) => ({ id: s.id, name: s.name })),
    serviceAreas: serializeVendor(profile, req).serviceAreas,
    isOnline: Boolean(profile.isOnline),
    bookingStats: {
      total: stats.total,
      pending: stats.pending,
      accepted: stats.accepted,
      completed: stats.completed,
      cancelled: stats.cancelled,
    },
    earnings: {
      total: stats.earnings,
      availableBalance: stats.earnings,
      transactions,
    },
    recentBookings: bookings.slice(0, 10).map(serializeBooking),
  });
});

const listBookings = asyncHandler(async (req, res) => {
  const profile = await getVendorProfile(req.user._id);
  const bookings = await Booking.find({ vendor: profile._id }).sort({ scheduledAt: -1 }).lean();
  return sendSuccess(res, bookings.map(serializeBooking));
});

const BOOKING_STATUSES = ['pending', 'accepted', 'completed', 'cancelled'];

const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!BOOKING_STATUSES.includes(status)) {
    return sendError(res, 422, 'Invalid booking status', 'VALIDATION_ERROR');
  }
  const profile = await getVendorProfile(req.user._id);
  const booking = await Booking.findOne({ vendor: profile._id, bookingRef: req.params.id });
  if (!booking) {
    const byId = await Booking.findOne({ vendor: profile._id, _id: req.params.id });
    if (!byId) return sendError(res, 404, 'Booking not found', 'NOT_FOUND');
    byId.status = status;
    await byId.save();
    return sendSuccess(res, serializeBooking(byId.toObject()), 'Booking updated');
  }
  booking.status = status;
  await booking.save();
  return sendSuccess(res, serializeBooking(booking.toObject()), 'Booking updated');
});

module.exports = { getSummary, listBookings, updateBookingStatus };
