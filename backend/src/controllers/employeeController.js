const mongoose = require('mongoose');
const EmployeeProfile = require('../models/EmployeeProfile');
const EmployeeDocument = require('../models/EmployeeDocument');
const EmployeeMedia = require('../models/EmployeeMedia');
const EmployeeVerification = require('../models/EmployeeVerification');
const AudioResponse = require('../models/AudioResponse');
const AuditLog = require('../models/AuditLog');
const Withdrawal = require('../models/Withdrawal');
const Attendance = require('../models/Attendance');
const path = require('path');
const fs = require('fs');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');
const { roleRequired } = require('../middleware/auth');

// Fields the employee may write through the onboarding wizard. Anything not
// listed here (status, reviewedBy, reviewNote) is admin-controlled.
const EDITABLE_SECTIONS = [
  'fullName', 'email', 'dateOfBirth', 'gender', 'currentAddress', 'permanentAddress',
  'emergencyContact', 'heightCm', 'weightKg', 'identifyingMarks', 'age', 'complexion',
  'hasTattoo', 'tattooDetails', 'hasBirthmark', 'birthmarkDetails',
  'bank', 'categories', 'profileTags', 'religion', 'caste', 'subCaste', 'skills', 'personality', 'food',
  'lifestyle', 'dressing', 'tourAttirePreference', 'shifts', 'workLocations',
  'internationalTravelReady', 'availabilityConfirmed', 'training', 'englishProficiency',
  'interestedInEnglishTraining', 'passport', 'interestedInPersonalityClasses', 'customAnswers',
];

async function getOrCreateProfile(userId) {
  let profile = await EmployeeProfile.findOne({ user: userId });
  if (!profile) profile = await EmployeeProfile.create({ user: userId });
  return profile;
}

function profileJSON(profile, extras = {}) {
  return { ...profile.toObject(), ...extras };
}

// GET /api/employee/profile — current profile + verification summary.
const getProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const verifications = await EmployeeVerification.find({ employee: profile._id }).lean();
  const documents = await EmployeeDocument.find({ employee: profile._id }).select('-fileName').lean();
  const media = await EmployeeMedia.find({ employee: profile._id }).select('-fileName').lean();
  return sendSuccess(res, profileJSON(profile, {
    documents: documents.map((d) => ({ ...d, uri: `/api/files/${d._id}` })),
    media: media.map((m) => ({ ...m, uri: `/api/files/${m._id}` })),
    verifications,
  }));
});

// PUT /api/employee/profile/draft — save any onboarding sections as draft.
const saveDraft = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  if (profile.status === 'active') {
    return sendError(res, 400, 'Profile is already active', 'PROFILE_LOCKED');
  }
  const body = req.body || {};
  // Empty strings from form inputs are meaningless for enums, dates and
  // numbers — normalise them to null so Mongoose validation stays clean.
  const clean = JSON.parse(JSON.stringify(body), (_k, v) => (v === '' ? null : v));
  for (const key of EDITABLE_SECTIONS) {
    if (clean[key] !== undefined) profile.set(key, clean[key]);
  }
  if (body.mobileVerified !== undefined) profile.mobileVerified = Boolean(body.mobileVerified);
  if (body.emailVerified !== undefined) profile.emailVerified = Boolean(body.emailVerified);
  await profile.save();
  return sendSuccess(res, { saved: true, status: profile.status }, 'Draft saved');
});

// POST /api/employee/profile/submit — move draft → pending for admin review.
const submitProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  if (!profile.fullName) return sendError(res, 400, 'Please complete basic details before submitting', 'INCOMPLETE_PROFILE');
  const docs = await EmployeeDocument.countDocuments({ employee: profile._id });
  if (docs === 0) return sendError(res, 400, 'At least one identity document is required', 'DOCUMENTS_REQUIRED');
  profile.status = 'pending';
  profile.submittedAt = new Date();
  await profile.save();
  await AuditLog.create({
    actor: req.user._id, actorRole: req.user.role, action: 'employee.submit',
    targetType: 'employee', targetId: profile._id, ip: req.ip,
  });
  const { notify } = require('./notificationController');
  await notify(req.user._id, {
    type: 'submission',
    title: 'Profile submitted for review',
    titleHi: 'प्रोफ़ाइल समीक्षा के लिए सबमिट हुई',
    body: 'Your profile has been submitted. Our team will review it and update you shortly.',
    bodyHi: 'आपकी प्रोफ़ाइल सबमिट हो गई है। हमारी टीम इसकी समीक्षा करेगी और आपको सूचित करेगी।',
    link: '/employee-home',
  });
  return sendSuccess(res, { status: profile.status }, 'Profile submitted for verification');
});

// ---------- Documents ----------
const DOCUMENT_TYPES = ['aadhaar_front', 'aadhaar_back', 'pan', 'pcc', 'medical', 'license', 'passport', 'other'];
const SENSITIVE_TYPES = ['aadhaar_front', 'aadhaar_back', 'pan', 'passport'];

const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'File is required', 'FILE_REQUIRED');
  const profile = await getOrCreateProfile(req.user._id);
  const type = String(req.body.type || '').toLowerCase();
  if (!DOCUMENT_TYPES.includes(type)) return sendError(res, 400, 'Invalid document type', 'VALIDATION_ERROR');

  const doc = await EmployeeDocument.create({
    employee: profile._id,
    user: req.user._id,
    type,
    label: req.body.label,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    sensitive: SENSITIVE_TYPES.includes(type),
  });

  // Keep a verification row in sync for mandatory types.
  if (['pcc', 'medical', 'aadhaar_front', 'aadhaar_back', 'pan', 'license', 'passport'].includes(type)) {
    await EmployeeVerification.findOneAndUpdate(
      { employee: profile._id, type },
      { employee: profile._id, user: req.user._id, type: type === 'aadhaar_front' || type === 'aadhaar_back' ? 'aadhaar' : type, documentId: doc._id, status: 'pending' },
      { upsert: true, new: true },
    );
  }
  return sendSuccess(res, { id: doc._id.toString(), type: doc.type, status: doc.status }, 'Document uploaded', 201);
});

const listDocuments = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const docs = await EmployeeDocument.find({ employee: profile._id }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, docs.map((d) => ({
    id: d._id.toString(), type: d.type, label: d.label, status: d.status,
    reviewNote: d.reviewNote, originalName: d.originalName, mimeType: d.mimeType,
    uri: `/api/files/${d._id}`, createdAt: d.createdAt,
  })));
});

const deleteDocument = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const doc = await EmployeeDocument.findOne({ _id: req.params.id, employee: profile._id });
  if (!doc) return sendError(res, 404, 'Document not found', 'NOT_FOUND');
  if (doc.status !== 'pending') return sendError(res, 400, 'Only pending documents can be deleted', 'DOCUMENT_LOCKED');
  await EmployeeVerification.deleteMany({ documentId: doc._id });
  await doc.deleteOne();
  return sendSuccess(res, { deleted: true }, 'Document deleted');
});

// ---------- Portfolio media ----------
const MEDIA_TYPES = ['photo', 'selfie', 'intro_video', 'short_dress', 'long_dress', 'bold_look', 'attractive_look', 'elegant_look', 'natural_look'];
const MIN_VIDEO_SEC = 15;
const MAX_VIDEO_SEC = 120; // intro video: 15s–2min
const PHOTO_TYPES = ['photo', 'short_dress', 'long_dress', 'bold_look', 'attractive_look', 'elegant_look', 'natural_look'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'File is required', 'FILE_REQUIRED');
  const type = String(req.body.type || '').toLowerCase();
  if (!MEDIA_TYPES.includes(type)) return sendError(res, 400, 'Invalid media type', 'VALIDATION_ERROR');
  const durationSec = req.body.durationSec !== undefined ? Number(req.body.durationSec) : undefined;
  if (type === 'intro_video' && (durationSec === undefined || durationSec < MIN_VIDEO_SEC || durationSec > MAX_VIDEO_SEC)) {
    return sendError(res, 400, `Intro video must be ${MIN_VIDEO_SEC}–${MAX_VIDEO_SEC} seconds`, 'VIDEO_DURATION_INVALID');
  }
  if (PHOTO_TYPES.includes(type)) {
    const mime = String(req.file.mimetype || '');
    if (!/^image\/(jpeg|png|jpg)$/.test(mime)) return sendError(res, 400, 'Only JPG/JPEG/PNG images are allowed', 'INVALID_FILE_TYPE');
    if (req.file.size > MAX_IMAGE_BYTES) return sendError(res, 400, 'Image must be 10MB or smaller', 'FILE_TOO_LARGE');
  }
  const profile = await getOrCreateProfile(req.user._id);
  if (req.body.consentGiven !== 'true' && req.body.consentGiven !== '1') {
    return sendError(res, 400, 'Explicit consent is required to upload media', 'CONSENT_REQUIRED');
  }
  const media = await EmployeeMedia.create({
    employee: profile._id,
    user: req.user._id,
    type,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    durationSec,
    consentGiven: true,
    visibleToClient: req.body.visibleToClient === 'true' || req.body.visibleToClient === '1',
    visibility: ['all_users', 'vip_clients'].includes(String(req.body.visibility)) ? String(req.body.visibility) : 'private',
  });
  return sendSuccess(res, { id: media._id.toString(), type: media.type, status: media.status }, 'Media uploaded', 201);
});

const listMedia = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const items = await EmployeeMedia.find({ employee: profile._id }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, items.map((m) => ({
    id: m._id.toString(), type: m.type, status: m.status, reviewNote: m.reviewNote,
    durationSec: m.durationSec, visibleToClient: m.visibleToClient, visibility: m.visibility, originalName: m.originalName,
    mimeType: m.mimeType, uri: `/api/files/${m._id}`, createdAt: m.createdAt,
  })));
});

const updateMedia = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const media = await EmployeeMedia.findOne({ _id: req.params.id, employee: profile._id });
  if (!media) return sendError(res, 404, 'Media not found', 'NOT_FOUND');
  if (req.body.visibleToClient !== undefined) media.visibleToClient = Boolean(req.body.visibleToClient);
  if (['private', 'all_users', 'vip_clients'].includes(String(req.body.visibility))) {
    media.visibility = String(req.body.visibility);
    media.visibleToClient = media.visibility !== 'private';
  }
  await media.save();
  return sendSuccess(res, { visibleToClient: media.visibleToClient, visibility: media.visibility }, 'Media updated');
});

const deleteMedia = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const media = await EmployeeMedia.findOne({ _id: req.params.id, employee: profile._id });
  if (!media) return sendError(res, 404, 'Media not found', 'NOT_FOUND');
  if (media.status !== 'pending') return sendError(res, 400, 'Only pending media can be deleted', 'MEDIA_LOCKED');
  await media.deleteOne();
  return sendSuccess(res, { deleted: true }, 'Media deleted');
});

// ---------- Withdrawals / payouts ----------
const MAX_WITHDRAWALS_PER_WEEK = 2;

const requestWithdrawal = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return sendError(res, 400, 'Valid amount is required', 'VALIDATION_ERROR');
  const upiId = String(req.body.upiId || profile.bank?.upiId || '').trim().toLowerCase();
  if (!upiId) return sendError(res, 400, 'UPI ID is required for payout', 'VALIDATION_ERROR');
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recent = await Withdrawal.countDocuments({ employee: profile._id, createdAt: { $gte: since }, status: { $in: ['pending', 'approved', 'paid'] } });
  if (recent >= MAX_WITHDRAWALS_PER_WEEK) {
    return sendError(res, 429, 'Maximum 2 withdrawals allowed per week', 'WITHDRAWAL_LIMIT');
  }
  const withdrawal = await Withdrawal.create({ employee: profile._id, user: req.user._id, amount, upiId });
  await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, action: 'employee.withdrawal.request', targetType: 'withdrawal', targetId: withdrawal._id, ip: req.ip });
  return sendSuccess(res, { id: withdrawal._id.toString(), status: withdrawal.status }, 'Withdrawal requested', 201);
});

const listWithdrawals = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const items = await Withdrawal.find({ employee: profile._id }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, items.map((w) => ({ id: w._id.toString(), amount: w.amount, upiId: w.upiId, status: w.status, note: w.note, createdAt: w.createdAt })));
});

// ---------- Audio responses ----------
const uploadAudio = asyncHandler(async (req, res) => {
  if (!req.file) return sendError(res, 400, 'File is required', 'FILE_REQUIRED');
  const questionId = String(req.body.questionId || '').trim();
  const section = String(req.body.section || '').trim().toUpperCase();
  if (!questionId || !section) return sendError(res, 400, 'questionId and section are required', 'VALIDATION_ERROR');
  if (req.body.consentGiven !== 'true' && req.body.consentGiven !== '1') {
    return sendError(res, 400, 'Explicit consent is required to record audio', 'CONSENT_REQUIRED');
  }
  const profile = await getOrCreateProfile(req.user._id);
  const audio = await AudioResponse.create({
    employee: profile._id,
    user: req.user._id,
    questionId,
    section,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    durationSec: req.body.durationSec !== undefined ? Number(req.body.durationSec) : undefined,
    transcript: req.body.transcript,
    consentGiven: true,
  });
  return sendSuccess(res, { id: audio._id.toString(), questionId: audio.questionId }, 'Audio saved', 201);
});

const listAudio = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const items = await AudioResponse.find({ employee: profile._id }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, items.map((a) => ({
    id: a._id.toString(), questionId: a.questionId, section: a.section, status: a.status,
    durationSec: a.durationSec, transcript: a.transcript, originalName: a.originalName,
    uri: `/api/files/${a._id}`, createdAt: a.createdAt,
  })));
});

const deleteAudio = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const audio = await AudioResponse.findOne({ _id: req.params.id, employee: profile._id });
  if (!audio) return sendError(res, 404, 'Recording not found', 'NOT_FOUND');
  await audio.deleteOne();
  return sendSuccess(res, { deleted: true }, 'Recording deleted');
});

// Authenticated file access for employee documents/media/audio. Owners and
// admins only — files are never publicly accessible.
const serveEmployeeFile = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return sendError(res, 404, 'File not found', 'NOT_FOUND');
  const id = req.params.id;
  const profile = await EmployeeProfile.findOne({ user: req.user._id }).select('_id').lean();
  const isAdmin = req.user.role === 'admin';

  const doc = await EmployeeDocument.findById(id).select('fileName employee user').lean();
  const media = doc ? null : await EmployeeMedia.findById(id).select('fileName employee user').lean();
  const audio = (doc || media) ? null : await AudioResponse.findById(id).select('fileName employee user').lean();
  const item = doc || media || audio;
  if (!item) return sendError(res, 404, 'File not found', 'NOT_FOUND');

  const isOwner = profile && item.employee.toString() === profile._id.toString();
  if (!isAdmin && !isOwner) return sendError(res, 403, 'Access denied', 'FORBIDDEN');

  const filePath = path.join(__dirname, '..', '..', 'uploads', path.basename(item.fileName));
  if (!fs.existsSync(filePath)) return sendError(res, 404, 'File not found', 'NOT_FOUND');
  return res.sendFile(filePath);
});

// GET /api/employee/profile/progress — section-wise completion for the
// A–K onboarding wizard plus pending documents and overall percentage.
const SECTION_CHECKS = {
  A: (p, d) => Boolean(p.fullName && p.gender && p.currentAddress) && ['aadhaar_front', 'aadhaar_back', 'pan', 'pcc', 'medical'].every((t) => d.some((x) => x.type === t)),
  B: (p) => Boolean(p.bank?.accountNumber && p.bank?.ifsc && p.bank?.upiId),
  C: (p) => Boolean(p.categories?.length),
  D: (p, d, m) => ['short_dress', 'long_dress', 'bold_look', 'attractive_look', 'elegant_look', 'natural_look'].every((s) => m.some((x) => x.type === s)) && m.some((x) => x.type === 'intro_video'),
  E: (p) => Boolean(p.skills?.highestEducation || p.skills?.languages?.length),
  F: (p) => Boolean(p.personality?.clientIntroText || p.personality?.communicationTags?.length),
  G: (p) => Boolean(p.food?.foodType || p.food?.favouriteDishes?.length),
  H: (p) => Boolean(p.lifestyle?.alcohol || p.lifestyle?.smoking || p.lifestyle?.otherDetails),
  I: (p) => Boolean(p.dressing?.length || p.tourAttirePreference),
  J: (p) => Boolean(p.shifts?.length || p.workLocations?.length || p.training?.modes?.length),
  K: (p) => Boolean(p.englishProficiency || p.passport?.available || p.interestedInPersonalityClasses || p.interestedInEnglishTraining),
};

const getProgress = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const po = profile.toObject();
  const docs = await EmployeeDocument.find({ employee: profile._id }).select('type status').lean();
  const media = await EmployeeMedia.find({ employee: profile._id }).select('slot type status').lean();
  const verifications = await EmployeeVerification.find({ employee: profile._id }).select('type status').lean();

  const sections = {};
  let done = 0;
  for (const [key, check] of Object.entries(SECTION_CHECKS)) {
    const complete = check(po, docs, media);
    sections[key] = { complete };
    if (complete) done += 1;
  }
  const total = Object.keys(SECTION_CHECKS).length;
  const pendingDocs = docs.filter((d) => d.status === 'pending' || d.status === 'rejected').map((d) => ({ type: d.type, status: d.status }));
  const pendingVerification = verifications.filter((v) => v.status !== 'approved').map((v) => ({ type: v.type, status: v.status }));

  return sendSuccess(res, {
    profileStatus: profile.status,
    completionPercent: Math.round((done / total) * 100),
    sections,
    pendingDocuments: pendingDocs,
    pendingVerifications: pendingVerification,
  });
});

// PUT /api/employee/location — update location only with explicit consent.
// No background tracking: this endpoint is called by user action only.
const updateLocation = asyncHandler(async (req, res) => {
  const { latitude, longitude, consent } = req.body || {};
  const hasCoords = latitude !== undefined && longitude !== undefined;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (hasCoords && (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180)) {
    return sendError(res, 400, 'Valid latitude and longitude are required', 'VALIDATION_ERROR');
  }
  const profile = await getOrCreateProfile(req.user._id);
  if (consent !== undefined) profile.locationConsent = Boolean(consent);
  if (!profile.locationConsent) {
    await profile.save();
    if (consent === false) return sendSuccess(res, { coordinates: null, consent: false, updatedAt: null }, 'Location sharing disabled');
    return sendError(res, 403, 'Location sharing consent is required', 'CONSENT_REQUIRED');
  }
  if (hasCoords) {
    profile.lastLocation = { latitude: lat, longitude: lng, updatedAt: new Date() };
  }
  await profile.save();
  return sendSuccess(res, {
    coordinates: profile.lastLocation?.latitude != null
      ? { latitude: profile.lastLocation.latitude, longitude: profile.lastLocation.longitude }
      : null,
    consent: true,
    updatedAt: profile.lastLocation?.updatedAt || null,
  }, hasCoords ? 'Location updated' : 'Location consent updated');
});

// GET /api/employee/location — own location status (never another employee's).
const getLocation = asyncHandler(async (req, res) => {
  const profile = await EmployeeProfile.findOne({ user: req.user._id }).select('locationConsent lastLocation').lean();
  return sendSuccess(res, {
    consent: Boolean(profile?.locationConsent),
    coordinates: profile?.lastLocation?.latitude != null
      ? { latitude: profile.lastLocation.latitude, longitude: profile.lastLocation.longitude }
      : null,
    updatedAt: profile?.lastLocation?.updatedAt || null,
  });
});

// ---- Attendance ----

const todayStr = () => new Date().toISOString().slice(0, 10);

// POST /api/employee/attendance/check-in — { latitude?, longitude? }
const checkIn = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  const date = todayStr();
  const existing = await Attendance.findOne({ employee: profile._id, date });
  if (existing?.checkInAt && !existing.checkOutAt) {
    return sendError(res, 400, 'Already checked in today', 'ALREADY_CHECKED_IN');
  }
  const { latitude, longitude } = req.body || {};
  const loc = profile.locationConsent && Number.isFinite(Number(latitude))
    ? { latitude: Number(latitude), longitude: Number(longitude) }
    : { latitude: null, longitude: null };
  const record = await Attendance.findOneAndUpdate(
    { employee: profile._id, date },
    { $set: { user: req.user._id, checkInAt: new Date(), checkInLocation: loc, status: 'present' }, $unset: { checkOutAt: 1, checkOutLocation: 1 } },
    { upsert: true, new: true },
  );
  return sendSuccess(res, { id: record._id.toString(), date, checkInAt: record.checkInAt }, 'Checked in');
});

// POST /api/employee/attendance/check-out — { latitude?, longitude? }
const checkOut = asyncHandler(async (req, res) => {
  const profile = await EmployeeProfile.findOne({ user: req.user._id }).select('_id').lean();
  if (!profile) return sendError(res, 404, 'Profile not found', 'NOT_FOUND');
  const date = todayStr();
  const record = await Attendance.findOne({ employee: profile._id, date, checkOutAt: null });
  if (!record) return sendError(res, 400, 'No active check-in for today', 'NOT_CHECKED_IN');
  const { latitude, longitude } = req.body || {};
  record.checkOutAt = new Date();
  if (profile && Number.isFinite(Number(latitude))) {
    // Only store checkout location when the employee has location consent.
    const full = await EmployeeProfile.findById(profile._id).select('locationConsent').lean();
    if (full?.locationConsent) record.checkOutLocation = { latitude: Number(latitude), longitude: Number(longitude) };
  }
  await record.save();
  return sendSuccess(res, { id: record._id.toString(), checkOutAt: record.checkOutAt }, 'Checked out');
});

// GET /api/employee/attendance/today — today's status + recent history.
const attendanceToday = asyncHandler(async (req, res) => {
  const profile = await EmployeeProfile.findOne({ user: req.user._id }).select('_id').lean();
  if (!profile) return sendSuccess(res, { today: null, recent: [] });
  const date = todayStr();
  const [today, recent] = await Promise.all([
    Attendance.findOne({ employee: profile._id, date }).lean(),
    Attendance.find({ employee: profile._id }).sort({ date: -1 }).limit(14).lean(),
  ]);
  return sendSuccess(res, {
    today: today ? { id: today._id.toString(), date: today.date, checkInAt: today.checkInAt, checkOutAt: today.checkOutAt, status: today.status } : null,
    recent: recent.map((r) => ({ id: r._id.toString(), date: r.date, checkInAt: r.checkInAt, checkOutAt: r.checkOutAt, status: r.status })),
  });
});

module.exports = {
  getProgress,
  checkIn,
  checkOut,
  attendanceToday,
  updateLocation,
  getLocation,
  serveEmployeeFile,
  getProfile,
  saveDraft,
  submitProfile,
  uploadDocument,
  listDocuments,
  deleteDocument,
  uploadMedia,
  listMedia,
  updateMedia,
  deleteMedia,
  requestWithdrawal,
  listWithdrawals,
  uploadAudio,
  listAudio,
  deleteAudio,
  getOrCreateProfile,
  roleRequired,
  mongoose,
};
