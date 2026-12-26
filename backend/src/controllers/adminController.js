const mongoose = require('mongoose');
const EmployeeProfile = require('../models/EmployeeProfile');
const EmployeeDocument = require('../models/EmployeeDocument');
const EmployeeMedia = require('../models/EmployeeMedia');
const EmployeeVerification = require('../models/EmployeeVerification');
const AudioResponse = require('../models/AudioResponse');
const AuditLog = require('../models/AuditLog');
const Withdrawal = require('../models/Withdrawal');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');

const EMPLOYEE_STATUSES = ['draft', 'pending', 'active', 'rejected', 'inactive'];
const REVIEW_STATUSES = ['approved', 'rejected'];
// Mandatory checks before an employee can be activated.
const REQUIRED_VERIFICATIONS = ['pcc', 'medical'];

async function audit(req, action, targetType, targetId, meta = {}) {
  await AuditLog.create({
    actor: req.user._id, actorRole: req.user.role, action,
    targetType, targetId, meta, ip: req.ip,
  });
}

function employeeQuery(filter = {}) {
  const query = {};
  if (filter.status && EMPLOYEE_STATUSES.includes(filter.status)) query.status = filter.status;
  if (filter.verification) {
    // verification=pcc:pending etc. — resolved in controller via lookup.
  }
  if (filter.search) {
    query.$or = [
      { fullName: { $regex: filter.search, $options: 'i' } },
      { 'bank.upiId': { $regex: filter.search, $options: 'i' } },
    ];
  }
  return query;
}

// GET /api/admin/stats — dashboard counters.
const stats = asyncHandler(async (req, res) => {
  const [total, pending, approved, rejected, inactive, draft, pendingPcc, pendingMedical, pendingDocs] = await Promise.all([
    EmployeeProfile.countDocuments(),
    EmployeeProfile.countDocuments({ status: 'pending' }),
    EmployeeProfile.countDocuments({ status: 'active' }),
    EmployeeProfile.countDocuments({ status: 'rejected' }),
    EmployeeProfile.countDocuments({ status: 'inactive' }),
    EmployeeProfile.countDocuments({ status: 'draft' }),
    EmployeeVerification.countDocuments({ type: 'pcc', status: 'pending' }),
    EmployeeVerification.countDocuments({ type: 'medical', status: 'pending' }),
    EmployeeDocument.countDocuments({ status: 'pending' }),
  ]);
  return sendSuccess(res, {
    totalEmployees: total,
    pendingApplications: pending,
    approvedEmployees: approved,
    rejectedApplications: rejected,
    inactiveProfiles: inactive + draft,
    pccPending: pendingPcc,
    medicalPending: pendingMedical,
    documentsPending: pendingDocs,
  });
});

// GET /api/admin/employees — list with search/filters.
const listEmployees = asyncHandler(async (req, res) => {
  const { status, search, verification } = req.query;
  let employeeIds = null;
  if (verification) {
    const [type, verStatus] = String(verification).split(':');
    const rows = await EmployeeVerification.find({ type, status: verStatus || 'pending' }).select('employee').lean();
    employeeIds = rows.map((r) => r.employee);
    if (employeeIds.length === 0) return sendSuccess(res, { employees: [], total: 0 });
  }
  const query = employeeQuery({ status });
  if (employeeIds) query._id = { $in: employeeIds };
  if (search) {
    // Match profile fields OR the linked user's email/mobile.
    const matchingUsers = await User.find({
      $or: [
        { email: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ],
    }).select('_id').lean();
    const userIds = matchingUsers.map((u) => u._id);
    const orClauses = [{ fullName: { $regex: search, $options: 'i' } }, { user: { $in: userIds } }];
    if (query.$or) query.$and = [{ $or: query.$or }, { $or: orClauses }];
    else query.$or = orClauses;
    delete query.fullName;
  }

  const [profiles, users] = await Promise.all([
    EmployeeProfile.find(query).sort({ updatedAt: -1 }).limit(200).lean(),
    User.find({ role: 'employee' }).select('name email mobile').lean(),
  ]);
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));
  const verifications = await EmployeeVerification.find({ employee: { $in: profiles.map((p) => p._id) } }).lean();
  const verMap = new Map();
  for (const v of verifications) {
    const key = `${v.employee}_${v.type}`;
    verMap.set(key, v.status);
  }
  const employees = profiles.map((p) => {
    const u = userMap.get(p.user.toString()) || {};
    return {
      id: p._id.toString(),
      userId: p.user.toString(),
      name: p.fullName || u.name,
      email: u.email,
      mobile: u.mobile,
      status: p.status,
      submittedAt: p.submittedAt,
      createdAt: p.createdAt,
      pccStatus: verMap.get(`${p._id}_pcc`) || 'pending',
      medicalStatus: verMap.get(`${p._id}_medical`) || 'pending',
    };
  });
  return sendSuccess(res, { employees, total: employees.length });
});

// GET /api/admin/employees/:id — full profile incl. sensitive sections (audit-logged).
const getEmployee = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return sendError(res, 400, 'Invalid employee id', 'VALIDATION_ERROR');
  const profile = await EmployeeProfile.findById(req.params.id).lean();
  if (!profile) return sendError(res, 404, 'Employee not found', 'NOT_FOUND');
  const user = await User.findById(profile.user).select('-passwordHash').lean();
  const [documents, media, audio, verifications] = await Promise.all([
    EmployeeDocument.find({ employee: profile._id }).sort({ createdAt: -1 }).lean(),
    EmployeeMedia.find({ employee: profile._id }).sort({ createdAt: -1 }).lean(),
    AudioResponse.find({ employee: profile._id }).sort({ createdAt: -1 }).lean(),
    EmployeeVerification.find({ employee: profile._id }).lean(),
  ]);
  await audit(req, 'employee.view_sensitive', 'employee', profile._id);
  const withId = (items) => items.map((i) => ({ ...i, id: i._id.toString(), uri: `/api/files/${i._id}` }));
  return sendSuccess(res, {
    profile: { ...profile, user },
    documents: withId(documents),
    media: withId(media),
    audio: withId(audio),
    verifications: verifications.map((v) => ({ ...v, id: v._id.toString() })),
  });
});

// GET /api/admin/employees/:id/location — last shared location (audit-logged).
const getEmployeeLocation = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return sendError(res, 400, 'Invalid employee id', 'VALIDATION_ERROR');
  const profile = await EmployeeProfile.findById(req.params.id).select('user fullName locationConsent lastLocation').lean();
  if (!profile) return sendError(res, 404, 'Employee not found', 'NOT_FOUND');
  await audit(req, 'employee.view_location', 'employee', profile._id);
  return sendSuccess(res, {
    employee: profile.fullName || '',
    consent: Boolean(profile.locationConsent),
    coordinates: profile.lastLocation?.latitude != null
      ? { latitude: profile.lastLocation.latitude, longitude: profile.lastLocation.longitude }
      : null,
    updatedAt: profile.lastLocation?.updatedAt || null,
  });
});

// PATCH /api/admin/employees/:id/status — approve/reject/activate/inactivate.
const updateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body || {};
  if (!EMPLOYEE_STATUSES.includes(status)) return sendError(res, 400, 'Invalid status', 'VALIDATION_ERROR');
  const profile = await EmployeeProfile.findById(req.params.id);
  if (!profile) return sendError(res, 404, 'Employee not found', 'NOT_FOUND');

  if (status === 'active') {
    const verifications = await EmployeeVerification.find({ employee: profile._id }).lean();
    const byType = new Map(verifications.map((v) => [v.type, v.status]));
    const missing = REQUIRED_VERIFICATIONS.filter((t) => byType.get(t) !== 'approved');
    if (missing.length) {
      return sendError(res, 400, `Cannot activate: ${missing.join(', ')} verification pending`, 'VERIFICATION_INCOMPLETE');
    }
    // Mandatory trainings must be completed before activation.
    const { TrainingProgram, TrainingAssignment } = require('../models/Training');
    const mandatory = await TrainingProgram.find({ mandatoryForActivation: true, status: 'published' }).select('_id title').lean();
    if (mandatory.length) {
      const assignments = await TrainingAssignment.find({ user: profile.user, program: { $in: mandatory.map((m) => m._id) } }).lean();
      const done = new Set(assignments.filter((a) => a.status === 'completed').map((a) => a.program.toString()));
      const incomplete = mandatory.filter((m) => !done.has(m._id.toString()));
      if (incomplete.length) {
        return sendError(res, 400, `Cannot activate: mandatory training incomplete — ${incomplete.map((m) => m.title).join(', ')}`, 'TRAINING_INCOMPLETE');
      }
    }
    // Notify the employee.
    const { notify } = require('./notificationController');
    await notify(profile.user, {
      type: 'profile_status',
      title: 'Congratulations! Your profile is now Active',
      titleHi: 'बधाई हो! आपकी प्रोफ़ाइल अब Active है',
      body: 'Your employee profile has been approved and activated. You can now access assigned work.',
      bodyHi: 'आपकी कर्मचारी प्रोफ़ाइल स्वीकृत और सक्रिय हो गई है। अब आप असाइन किए गए काम तक पहुँच सकते हैं।',
      link: '/employee-home',
    });
  }
  profile.status = status;
  if (note !== undefined) profile.reviewNote = String(note).slice(0, 1000);
  profile.reviewedBy = req.user._id;
  await profile.save();
  await User.updateOne({ _id: profile.user }, { isActive: status !== 'rejected' && status !== 'inactive' });
  await audit(req, `employee.${status}`, 'employee', profile._id, { note });
  return sendSuccess(res, { status: profile.status }, 'Status updated');
});

// Generic review handler for documents / verifications / media / audio.
async function reviewItem(req, res, Model, itemName) {
  const { status, note } = req.body || {};
  if (!REVIEW_STATUSES.includes(status)) return sendError(res, 400, 'status must be approved or rejected', 'VALIDATION_ERROR');
  const item = await Model.findById(req.params.id);
  if (!item) return sendError(res, 404, `${itemName} not found`, 'NOT_FOUND');
  item.status = status;
  item.reviewNote = note ? String(note).slice(0, 1000) : undefined;
  item.reviewedBy = req.user._id;
  item.reviewedAt = new Date();
  await item.save();
  // Notify the employee about the review outcome.
  if (item.user) {
    const { notify } = require('./notificationController');
    await notify(item.user, {
      type: 'document_review',
      title: status === 'approved' ? `${itemName} approved` : `${itemName} needs attention`,
      body: status === 'approved' ? `Your ${itemName} was approved by admin.` : `Your ${itemName} was rejected${item.reviewNote ? `: ${item.reviewNote}` : '.'} Please re-upload.`,
      link: '/employee-onboarding',
    });
  }

  // Sync verification rows when a linked document changes.
  if (Model === EmployeeDocument) {
    await EmployeeVerification.updateMany(
      { documentId: item._id },
      { status, reviewNote: item.reviewNote, reviewedBy: req.user._id, reviewedAt: item.reviewedAt },
    );
    // Also sync by type so a re-uploaded doc of same type updates its check.
    await EmployeeVerification.updateMany(
      { employee: item.employee, type: item.type },
      { status, reviewNote: item.reviewNote, reviewedBy: req.user._id, reviewedAt: item.reviewedAt },
    );
  }
  await audit(req, `${itemName}.${status}`, itemName, item._id, { note });
  return sendSuccess(res, { id: item._id.toString(), status }, `${itemName} ${status}`);
}

const reviewDocument = (req, res) => reviewItem(req, res, EmployeeDocument, 'document');
const reviewVerification = (req, res) => reviewItem(req, res, EmployeeVerification, 'verification');
const reviewMedia = (req, res) => reviewItem(req, res, EmployeeMedia, 'media');

// GET /api/admin/withdrawals — payout requests with employee info.
const listWithdrawals = asyncHandler(async (req, res) => {
  const items = await Withdrawal.find().sort({ createdAt: -1 }).limit(200).lean();
  const empIds = [...new Set(items.map((w) => w.employee.toString()))];
  const profiles = await EmployeeProfile.find({ _id: { $in: empIds } }).populate('user', 'name email mobile').lean();
  const map = new Map(profiles.map((p) => [p._id.toString(), p]));
  return sendSuccess(res, items.map((w) => ({
    id: w._id.toString(), amount: w.amount, upiId: w.upiId, status: w.status, note: w.note,
    employee: map.get(w.employee.toString())?.user?.name || '—',
    createdAt: w.createdAt,
  })));
});

// PATCH /api/admin/withdrawals/:id — approve/reject/mark paid with optional note.
const reviewWithdrawal = asyncHandler(async (req, res) => {
  const { status, note } = req.body || {};
  if (!['approved', 'rejected', 'paid'].includes(status)) return sendError(res, 400, 'Invalid status', 'VALIDATION_ERROR');
  const w = await Withdrawal.findById(req.params.id);
  if (!w) return sendError(res, 404, 'Withdrawal not found', 'NOT_FOUND');
  if (w.status !== 'pending') return sendError(res, 400, 'Withdrawal already processed', 'ALREADY_PROCESSED');
  w.status = status;
  if (note) w.note = String(note).slice(0, 500);
  w.reviewedBy = req.user._id;
  w.reviewedAt = new Date();
  await w.save();
  await audit(req, 'admin.withdrawal.review', 'withdrawal', w._id, { status });
  return sendSuccess(res, { id: w._id.toString(), status: w.status }, 'Withdrawal updated');
});

// POST /api/admin/announcements — broadcast a notification to all active employees.
const sendAnnouncement = asyncHandler(async (req, res) => {
  const { title, titleHi, body, bodyHi, link } = req.body || {};
  if (!title || !String(title).trim() || !body || !String(body).trim()) {
    return sendError(res, 400, 'Title and body are required', 'VALIDATION_ERROR');
  }
  const users = await User.find({ role: 'employee', isActive: true }).select('_id').lean();
  const { notify } = require('./notificationController');
  await Promise.allSettled(users.map((u) => notify(u._id, {
    type: 'announcement',
    title: String(title).trim().slice(0, 200),
    titleHi: titleHi ? String(titleHi).trim().slice(0, 200) : undefined,
    body: String(body).trim().slice(0, 1000),
    bodyHi: bodyHi ? String(bodyHi).trim().slice(0, 1000) : undefined,
    link: link ? String(link).slice(0, 200) : '/notifications',
  })));
  await audit(req, 'admin.announcement', 'announcement', null, { recipients: users.length });
  return sendSuccess(res, { recipients: users.length }, `Announcement sent to ${users.length} employees`);
});

// GET /api/admin/attendance?employee=<profileId>&from=YYYY-MM-DD&to=YYYY-MM-DD
const listAttendance = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.employee && mongoose.Types.ObjectId.isValid(req.query.employee)) filter.employee = req.query.employee;
  if (req.query.from) filter.date = { ...(filter.date || {}), $gte: String(req.query.from) };
  if (req.query.to) filter.date = { ...(filter.date || {}), $lte: String(req.query.to) };
  const items = await Attendance.find(filter).populate('user', 'name mobile').sort({ date: -1, checkInAt: -1 }).limit(500).lean();
  return sendSuccess(res, items.map((a) => ({
    id: a._id.toString(), date: a.date, employee: a.user?.name || '—', mobile: a.user?.mobile,
    checkInAt: a.checkInAt, checkOutAt: a.checkOutAt || null, status: a.status,
  })));
});

// PATCH /api/admin/employees/:id/services — assign service catalog ids.
const updateEmployeeServices = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return sendError(res, 400, 'Invalid employee id', 'VALIDATION_ERROR');
  const ids = Array.isArray(req.body.serviceIds) ? req.body.serviceIds.map(String).slice(0, 100) : null;
  if (!ids) return sendError(res, 400, 'serviceIds array is required', 'VALIDATION_ERROR');
  const Service = require('../models/Service');
  const valid = await Service.find({ id: { $in: ids }, isActive: true }).select('id').lean();
  const validIds = valid.map((v) => v.id);
  const profile = await EmployeeProfile.findByIdAndUpdate(req.params.id, { $set: { assignedServices: validIds } }, { new: true }).select('assignedServices').lean();
  if (!profile) return sendError(res, 404, 'Employee not found', 'NOT_FOUND');
  await audit(req, 'employee.services_update', 'employee', req.params.id, { count: validIds.length });
  return sendSuccess(res, { assignedServices: profile.assignedServices }, 'Services updated');
});

// GET /api/admin/audit-logs
const auditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean();
  return sendSuccess(res, logs);
});

module.exports = {
  stats,
  listEmployees,
  getEmployee,
  getEmployeeLocation,
  listAttendance,
  sendAnnouncement,
  updateEmployeeServices,
  updateStatus,
  reviewDocument,
  reviewVerification,
  reviewMedia,
  listWithdrawals,
  reviewWithdrawal,
  auditLogs,
};
