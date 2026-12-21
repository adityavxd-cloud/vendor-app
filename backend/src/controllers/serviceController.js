const Service = require('../models/Service');
const VendorProfile = require('../models/VendorProfile');
const { sendSuccess } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');

const listServices = asyncHandler(async (_req, res) => {
  const services = await Service.find({ isActive: true }).sort({ name: 1 }).lean();
  return sendSuccess(res, services.map((s) => ({ id: s.id, name: s.name, description: s.description })));
});

const getMyServices = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findOne({ user: req.user._id }).select('services').lean();
  return sendSuccess(res, profile?.services || []);
});

const updateMyServices = asyncHandler(async (req, res) => {
  const requested = Array.isArray(req.body.serviceIds) ? req.body.serviceIds : req.body.services;
  if (!Array.isArray(requested)) {
    return res.status(422).json({ success: false, message: 'serviceIds must be an array', code: 'VALIDATION_ERROR' });
  }
  const valid = await Service.find({ id: { $in: requested }, isActive: true }).select('id').lean();
  const validIds = valid.map((s) => s.id);

  const profile = await VendorProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { services: validIds } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return sendSuccess(res, profile.services, 'Services updated');
});

module.exports = { listServices, getMyServices, updateMyServices };
