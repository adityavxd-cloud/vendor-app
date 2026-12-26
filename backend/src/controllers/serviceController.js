const Service = require('../models/Service');
const VendorProfile = require('../models/VendorProfile');
const ServiceReview = require('../models/ServiceReview');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');

const listServices = asyncHandler(async (_req, res) => {
  const services = await Service.find({ isActive: true }).sort({ name: 1 }).lean();
  return sendSuccess(res, services.map((s) => ({ id: s.id, name: s.name, description: s.description, category: s.category, price: s.price, arrivalOptions: s.arrivalOptions, ratingAvg: s.ratingAvg || 0, reviewCount: s.reviewCount || 0 })));
});

// POST /api/services/:id/reviews — authenticated review (one per user per service).
const addReview = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ id: req.params.id, isActive: true });
  if (!service) return sendError(res, 404, 'Service not found', 'NOT_FOUND');
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return sendError(res, 400, 'Rating must be 1-5', 'VALIDATION_ERROR');
  const comment = String(req.body.comment || '').slice(0, 1000);
  await ServiceReview.findOneAndUpdate(
    { service: service.id, user: req.user._id },
    { $set: { rating, comment } },
    { upsert: true, new: true },
  );
  const agg = await ServiceReview.aggregate([{ $match: { service: service.id } }, { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  service.ratingAvg = Math.round((agg[0]?.avg || 0) * 10) / 10;
  service.reviewCount = agg[0]?.count || 0;
  await service.save();
  return sendSuccess(res, { ratingAvg: service.ratingAvg, reviewCount: service.reviewCount }, 'Review saved');
});

// GET /api/services/:id/reviews — public review list (no user ids exposed).
const listReviews = asyncHandler(async (req, res) => {
  const reviews = await ServiceReview.find({ service: req.params.id }).sort({ createdAt: -1 }).limit(50).populate('user', 'name').lean();
  return sendSuccess(res, reviews.map((r) => ({ id: r._id.toString(), rating: r.rating, comment: r.comment, reviewer: r.user?.name || 'Customer', createdAt: r.createdAt })));
});

// ---- Admin service management ----

const listAllServices = asyncHandler(async (_req, res) => {
  const services = await Service.find().sort({ category: 1, name: 1 }).lean();
  return sendSuccess(res, services.map((s) => ({ ...s, _id: undefined, id: s.id })));
});

const slugify = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);

const createService = asyncHandler(async (req, res) => {
  const { name, description, category, price, arrivalOptions } = req.body || {};
  if (!name || !String(name).trim()) return sendError(res, 400, 'Service name is required', 'VALIDATION_ERROR');
  let id = slugify(name);
  if (!id) return sendError(res, 400, 'Service name must contain letters or numbers', 'VALIDATION_ERROR');
  if (await Service.exists({ id })) id = `${id}_${Date.now().toString(36)}`;
  const service = await Service.create({
    id, name: String(name).trim(), description: String(description || '').slice(0, 1000),
    category: String(category || 'other').trim().slice(0, 60).toLowerCase(),
    price: Math.max(0, Number(price) || 0),
    arrivalOptions: Array.isArray(arrivalOptions) && arrivalOptions.length ? arrivalOptions.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [5, 10, 20, 25],
  });
  return sendSuccess(res, { id: service.id }, 'Service created', 201);
});

const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ id: req.params.id });
  if (!service) return sendError(res, 404, 'Service not found', 'NOT_FOUND');
  const { name, description, category, price, arrivalOptions, isActive } = req.body || {};
  if (name !== undefined) service.name = String(name).trim();
  if (description !== undefined) service.description = String(description).slice(0, 1000);
  if (category !== undefined) service.category = String(category).trim().slice(0, 60).toLowerCase();
  if (price !== undefined) service.price = Math.max(0, Number(price) || 0);
  if (arrivalOptions !== undefined) service.arrivalOptions = Array.isArray(arrivalOptions) ? arrivalOptions.map(Number).filter((n) => Number.isFinite(n) && n > 0) : service.arrivalOptions;
  if (isActive !== undefined) service.isActive = Boolean(isActive);
  await service.save();
  return sendSuccess(res, { id: service.id }, 'Service updated');
});

const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findOneAndUpdate({ id: req.params.id }, { $set: { isActive: false } }, { new: true });
  if (!service) return sendError(res, 404, 'Service not found', 'NOT_FOUND');
  return sendSuccess(res, { id: service.id, isActive: false }, 'Service deactivated');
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

module.exports = { listServices, getMyServices, updateMyServices, listAllServices, createService, updateService, deleteService, addReview, listReviews };
