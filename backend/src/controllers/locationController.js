const { body } = require('express-validator');
const VendorProfile = require('../models/VendorProfile');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');

const updateLocationValidation = [
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('online').optional().isBoolean(),
  body('consent').optional().isBoolean(),
];

async function getOrCreateProfile(userId) {
  let profile = await VendorProfile.findOne({ user: userId });
  if (!profile) profile = await VendorProfile.create({ user: userId });
  return profile;
}

// Location is only stored when the vendor has explicitly consented.
// No background tracking is performed by this API.
const updateCurrentLocation = asyncHandler(async (req, res) => {
  const { latitude, longitude, online, consent } = req.body;
  const profile = await getOrCreateProfile(req.user._id);

  if (consent !== undefined) profile.locationConsent = Boolean(consent);
  if (online !== undefined) profile.isOnline = Boolean(online);

  if (profile.locationConsent && consent !== false) {
    profile.lastLocation = {
      latitude: Number(latitude),
      longitude: Number(longitude),
      updatedAt: new Date(),
    };
  }

  await profile.save();
  return sendSuccess(res, {
    coordinates: profile.lastLocation?.latitude != null
      ? { latitude: profile.lastLocation.latitude, longitude: profile.lastLocation.longitude }
      : null,
    online: profile.isOnline,
    consent: profile.locationConsent,
    updatedAt: profile.lastLocation?.updatedAt || null,
  }, 'Location updated');
});

const getCurrentLocation = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findOne({ user: req.user._id }).lean();
  if (!profile) return sendError(res, 404, 'Vendor profile not found', 'NOT_FOUND');
  return sendSuccess(res, {
    coordinates: profile.lastLocation?.latitude != null
      ? { latitude: profile.lastLocation.latitude, longitude: profile.lastLocation.longitude }
      : null,
    online: Boolean(profile.isOnline),
    consent: Boolean(profile.locationConsent),
    updatedAt: profile.lastLocation?.updatedAt || null,
  });
});

const updateOnlineStatus = asyncHandler(async (req, res) => {
  const online = Boolean(req.body.online);
  const profile = await getOrCreateProfile(req.user._id);
  profile.isOnline = online;
  await profile.save();
  return sendSuccess(res, { online: profile.isOnline }, 'Status updated');
});

module.exports = {
  updateLocationValidation,
  validate,
  updateCurrentLocation,
  getCurrentLocation,
  updateOnlineStatus,
};
