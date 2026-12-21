const path = require('path');
const fs = require('fs');
const { body } = require('express-validator');
const VendorProfile = require('../models/VendorProfile');
const Service = require('../models/Service');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');
const { maskPan, maskAadhaar, maskAccountNumber } = require('../utils/mask');
const { calculateProfileCompletion } = require('../utils/profileCompletion');

const SENSITIVE_PATTERNS = {
  panNumber: /^[A-Z]{5}[0-9]{4}[A-Z]$/i,
  aadhaarNumber: /^\d{12}$/,
  accountNumber: /^\d{9,18}$/,
};

// Masked values returned by GET (e.g. "ABCDE****F", "XXXX XXXX 1234") must never
// overwrite the real stored secrets. Only strict-format values are persisted.
function isMaskedOrInvalid(field, value) {
  if (value === undefined || value === null) return true;
  if (typeof value !== 'string') return true;
  return !SENSITIVE_PATTERNS[field].test(value.trim());
}

function serializeDocument(doc) {
  if (!doc) return undefined;
  return {
    name: doc.name || '',
    uri: doc.fileName ? `/api/files/${doc.fileName}` : undefined,
    referenceId: doc.referenceId || '',
    uploadedAt: doc.uploadedAt ? new Date(doc.uploadedAt).toISOString() : new Date().toISOString(),
    status: doc.status || 'pending',
  };
}

// Returns the vendor profile in the frontend VendorProfile shape.
// PAN / Aadhaar / bank account are ALWAYS masked in API responses.
function serializeVendor(profile, req) {
  const base = process.env.API_PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  const doc = (d) => {
    const serialized = serializeDocument(d);
    if (serialized?.uri) serialized.uri = `${base}${serialized.uri}`;
    return serialized;
  };
  const serviceAreas = (profile.serviceAreas || []).map((area) => ({
    id: area._id ? area._id.toString() : undefined,
    label: area.label || '',
    city: area.city || '',
    state: area.state || '',
    locality: area.locality || '',
    pincode: area.pincode || '',
    country: area.country || 'India',
    coordinates: area.coordinates
      ? { latitude: area.coordinates.latitude, longitude: area.coordinates.longitude }
      : undefined,
    source: area.source || 'manual',
    radiusKm: area.radiusKm || 5,
    isPrimary: Boolean(area.isPrimary),
  }));

  return {
    fullName: profile.fullName || '',
    dateOfBirth: profile.dateOfBirth || '',
    mobileNumber: profile.mobileNumber || '',
    emailAddress: profile.emailAddress || '',
    profilePhotoUri: profile.profilePhoto ? `${base}/api/files/${profile.profilePhoto}` : undefined,
    houseNumber: profile.houseNumber || '',
    street: profile.street || '',
    city: profile.city || '',
    state: profile.state || '',
    pincode: profile.pincode || '',
    panNumber: maskPan(profile.panNumber) || '',
    panDocument: doc(profile.panDocument),
    aadhaarNumber: maskAadhaar(profile.aadhaarNumber) || '',
    aadhaarDocument: doc(profile.aadhaarDocument),
    accountHolderName: profile.accountHolderName || '',
    accountNumber: maskAccountNumber(profile.accountNumber) || '',
    ifscCode: profile.ifscCode || '',
    bankName: profile.bankName || '',
    workExperience: profile.workExperience || '',
    skills: profile.skills || [],
    previousWorkDetails: profile.previousWorkDetails || '',
    professionalDescription: profile.professionalDescription || '',
    services: profile.services || [],
    serviceAreas,
    profileCompletion: calculateProfileCompletion(profile.toObject ? profile.toObject() : profile),
    verificationStatus: profile.verificationStatus || 'pending',
    createdAt: profile.createdAt ? new Date(profile.createdAt).toISOString() : new Date().toISOString(),
    isOnline: Boolean(profile.isOnline),
    locationConsent: Boolean(profile.locationConsent),
  };
}

async function getOrCreateProfile(userId) {
  let profile = await VendorProfile.findOne({ user: userId });
  if (!profile) profile = await VendorProfile.create({ user: userId });
  return profile;
}

const ALLOWED_PROFILE_FIELDS = [
  'fullName', 'dateOfBirth', 'mobileNumber', 'emailAddress', 'houseNumber', 'street',
  'city', 'state', 'pincode', 'panNumber', 'aadhaarNumber', 'accountHolderName',
  'accountNumber', 'ifscCode', 'bankName', 'workExperience', 'skills',
  'previousWorkDetails', 'professionalDescription',
];

const updateProfileValidation = [
  body('fullName').optional().isLength({ max: 120 }),
  body('mobileNumber').optional().matches(/^[6-9]\d{9}$/).withMessage('Valid 10-digit mobile number required'),
  body('emailAddress').optional().isEmail().withMessage('Valid email required'),
  body('pincode').optional().matches(/^\d{6}$/).withMessage('Valid 6-digit pincode required'),
  body('ifscCode').optional().matches(/^[A-Z]{4}0[A-Z0-9]{6}$/i).withMessage('Invalid IFSC format'),
  body('skills').optional().isArray(),
  body('services').optional().isArray(),
];

const getProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  return sendSuccess(res, serializeVendor(profile, req));
});

const updateProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const bodyData = { ...req.body };

  // Never let masked/invalid values overwrite stored secrets.
  for (const field of Object.keys(SENSITIVE_PATTERNS)) {
    if (isMaskedOrInvalid(field, bodyData[field])) delete bodyData[field];
  }

  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (bodyData[field] !== undefined) {
      profile[field] = field === 'panNumber' || field === 'aadhaarNumber' || field === 'accountNumber'
        ? String(bodyData[field]).toUpperCase().replace(/\s/g, '')
        : bodyData[field];
    }
  }

  if (Array.isArray(bodyData.services)) {
    const validIds = await Service.find({ id: { $in: bodyData.services }, isActive: true }).select('id');
    const validSet = new Set(validIds.map((s) => s.id));
    profile.services = bodyData.services.filter((id) => validSet.has(id));
  }

  if (Array.isArray(bodyData.serviceAreas)) {
    profile.serviceAreas = sanitizeServiceAreas(bodyData.serviceAreas);
  }

  await profile.save();
  return sendSuccess(res, serializeVendor(profile, req), 'Profile updated');
});

function sanitizeServiceAreas(areas) {
  if (!Array.isArray(areas)) return [];
  return areas.slice(0, 20).map((area) => ({
    label: String(area.label || '').slice(0, 200),
    city: String(area.city || '').slice(0, 100),
    state: String(area.state || '').slice(0, 100),
    locality: String(area.locality || '').slice(0, 100),
    pincode: String(area.pincode || '').replace(/\D/g, '').slice(0, 6),
    country: String(area.country || 'India').slice(0, 60),
    coordinates: area.coordinates && Number.isFinite(area.coordinates.latitude) && Number.isFinite(area.coordinates.longitude)
      ? { latitude: Number(area.coordinates.latitude), longitude: Number(area.coordinates.longitude) }
      : undefined,
    source: ['gps', 'manual', 'search'].includes(area.source) ? area.source : 'manual',
    radiusKm: Math.min(Math.max(Number(area.radiusKm) || 5, 1), 200),
    isPrimary: Boolean(area.isPrimary),
  }));
}

const updateServiceAreas = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const areas = sanitizeServiceAreas(req.body.serviceAreas);
  if (areas.length && !areas.some((a) => a.isPrimary)) areas[0].isPrimary = true;
  profile.serviceAreas = areas;
  await profile.save();
  return sendSuccess(res, serializeVendor(profile, req).serviceAreas, 'Service areas updated');
});

const uploadProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'Photo file is required', 'FILE_REQUIRED');
  const profile = await getOrCreateProfile(req.user._id);
  profile.profilePhoto = req.file.filename;
  await profile.save();
  const base = process.env.API_PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  return sendSuccess(res, { profilePhotoUri: `${base}/api/files/${req.file.filename}` }, 'Profile photo uploaded');
});

const DOCUMENT_TYPES = ['pan', 'aadhaar'];

const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'Document file is required', 'FILE_REQUIRED');
  const type = String(req.body.documentType || '').toLowerCase();
  if (!DOCUMENT_TYPES.includes(type)) return sendError(res, 400, 'documentType must be pan or aadhaar', 'VALIDATION_ERROR');

  const profile = await getOrCreateProfile(req.user._id);
  const referenceId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const doc = {
    name: req.body.name || `${type.toUpperCase()} Document`,
    fileName: req.file.filename,
    referenceId,
    uploadedAt: new Date(),
    status: 'pending',
  };
  if (type === 'pan') profile.panDocument = doc;
  else profile.aadhaarDocument = doc;
  await profile.save();

  const base = process.env.API_PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  return sendSuccess(res, { referenceId, uri: `${base}/api/files/${req.file.filename}` }, 'Document uploaded securely');
});

const serveFile = asyncHandler(async (req, res) => {
  const fileName = path.basename(req.params.filename); // prevent path traversal
  const filePath = path.join(__dirname, '..', '..', 'uploads', fileName);
  if (!fs.existsSync(filePath)) return sendError(res, 404, 'File not found', 'NOT_FOUND');
  return res.sendFile(filePath);
});

module.exports = {
  getProfile,
  updateProfile,
  updateProfileValidation,
  updateServiceAreas,
  uploadProfilePhoto,
  uploadDocument,
  serveFile,
  serializeVendor,
};
