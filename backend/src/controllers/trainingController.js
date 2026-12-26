const { TrainingProgram, TrainingLesson, TrainingAssignment } = require('../models/Training');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { notify } = require('./notificationController');
const { asyncHandler } = require('../utils/asyncHandler');
const path = require('path');
const fs = require('fs');

// ---------- Employee ----------

// GET /api/employee/trainings — my assignments with program summary.
const listMyTrainings = asyncHandler(async (req, res) => {
  const items = await TrainingAssignment.find({ user: req.user._id }).populate({ path: 'program', select: 'title description language mode trainerName schedule durationMin meetingLink location status mandatoryForActivation' }).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, items.map((a) => ({
    id: a._id.toString(),
    status: a.status,
    program: a.program ? { id: a.program._id.toString(), title: a.program.title, description: a.program.description, language: a.program.language, mode: a.program.mode, trainerName: a.program.trainerName, schedule: a.program.schedule, durationMin: a.program.durationMin, meetingLink: a.program.meetingLink, location: a.program.location } : null,
    completedLessons: (a.completedLessonIds || []).length,
    quizScore: a.quizScore,
    certificateIssued: a.certificateIssued,
    completedAt: a.completedAt,
    attendance: a.attendance,
  })));
});

// GET /api/employee/trainings/:id — program + lessons + my progress.
const getMyTraining = asyncHandler(async (req, res) => {
  const assignment = await TrainingAssignment.findOne({ _id: req.params.id, user: req.user._id }).populate('program');
  if (!assignment) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  const lessons = await TrainingLesson.find({ program: assignment.program._id }).sort({ order: 1 }).lean();
  return sendSuccess(res, {
    assignment: { id: assignment._id.toString(), status: assignment.status, completedLessonIds: assignment.completedLessonIds.map(String), quizScore: assignment.quizScore, certificateIssued: assignment.certificateIssued, completedAt: assignment.completedAt },
    program: assignment.program,
    lessons: lessons.map((l) => ({ id: l._id.toString(), title: l.title, type: l.type, order: l.order, content: l.content, originalName: l.originalName, mimeType: l.mimeType, uri: l.fileName ? `/api/files/${l._id}` : undefined })),
  });
});

// POST /api/employee/trainings/:id/lessons/:lessonId/complete — mark a lesson done.
const completeLesson = asyncHandler(async (req, res) => {
  const assignment = await TrainingAssignment.findOne({ _id: req.params.id, user: req.user._id }).populate('program');
  if (!assignment) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  if (assignment.status === 'completed') return sendError(res, 400, 'Training already completed', 'ALREADY_COMPLETED');
  const lesson = await TrainingLesson.findOne({ _id: req.params.lessonId, program: assignment.program });
  if (!lesson) return sendError(res, 404, 'Lesson not found', 'NOT_FOUND');
  if (lesson.type === 'quiz') {
    let quiz = {};
    try { quiz = JSON.parse(lesson.content || '{}'); } catch { quiz = {}; }
    const correct = Number(req.body.answerIndex) === Number(quiz.answerIndex);
    if (!correct) {
      assignment.status = 'failed';
      await assignment.save();
      return sendError(res, 400, 'Incorrect answer — retake required', 'QUIZ_FAILED');
    }
    assignment.quizScore = 100;
  }
  if (!assignment.completedLessonIds.some((id) => id.toString() === lesson._id.toString())) {
    assignment.completedLessonIds.push(lesson._id);
  }
  if (assignment.status === 'assigned' || assignment.status === 'assessment_pending') assignment.status = 'in_progress';
  await assignment.save();
  const total = await TrainingLesson.countDocuments({ program: assignment.program });
  // If every lesson is done except quiz-type lessons still unpassed, mark assessment pending.
  if (assignment.completedLessonIds.length >= total) {
    const quizLessons = await TrainingLesson.find({ program: assignment.program, type: 'quiz' }).select('_id').lean();
    const allQuizzesDone = quizLessons.every((q) => assignment.completedLessonIds.some((id) => id.toString() === q._id.toString()));
    assignment.status = allQuizzesDone ? 'completed' : 'assessment_pending';
    if (assignment.status === 'completed' && !assignment.completedAt) {
      assignment.completedAt = new Date();
      if (assignment.program?.issueCertificate) assignment.certificateIssued = true;
    }
    await assignment.save();
  }
  return sendSuccess(res, { completed: assignment.completedLessonIds.length, total, status: assignment.status }, 'Lesson completed');
});

// POST /api/employee/trainings/:id/complete — finish program (all lessons done).
const completeTraining = asyncHandler(async (req, res) => {
  const assignment = await TrainingAssignment.findOne({ _id: req.params.id, user: req.user._id }).populate('program');
  if (!assignment) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  const total = await TrainingLesson.countDocuments({ program: assignment.program._id });
  if (total === 0 || assignment.completedLessonIds.length < total) {
    return sendError(res, 400, 'Complete all lessons before finishing', 'LESSONS_INCOMPLETE');
  }
  assignment.status = 'completed';
  assignment.completedAt = new Date();
  if (assignment.program.issueCertificate) assignment.certificateIssued = true;
  await assignment.save();
  return sendSuccess(res, { status: assignment.status, certificateIssued: assignment.certificateIssued }, 'Training completed');
});

// ---------- Admin ----------

const listPrograms = asyncHandler(async (req, res) => {
  const programs = await TrainingProgram.find().sort({ createdAt: -1 }).lean();
  const counts = await TrainingAssignment.aggregate([{ $group: { _id: '$program', total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } }]);
  const map = new Map(counts.map((c) => [c._id.toString(), c]));
  return sendSuccess(res, programs.map((p) => ({ ...p, id: p._id.toString(), assigned: map.get(p._id.toString())?.total || 0, completed: map.get(p._id.toString())?.completed || 0, lessonCount: undefined })));
});

const createProgram = asyncHandler(async (req, res) => {
  const { title, description, language, mode, trainerName, schedule, durationMin, meetingLink, location, mandatoryForActivation, issueCertificate, status } = req.body || {};
  if (!title || !title.trim()) return sendError(res, 400, 'Title is required', 'VALIDATION_ERROR');
  const program = await TrainingProgram.create({
    title: title.trim(), description, language: language === 'hi' ? 'hi' : 'en', mode: mode === 'offline' ? 'offline' : 'online',
    trainerName, schedule, durationMin: Number(durationMin) || undefined, meetingLink, location,
    mandatoryForActivation: Boolean(mandatoryForActivation), issueCertificate: Boolean(issueCertificate),
    status: ['draft', 'published'].includes(status) ? status : 'draft', createdBy: req.user._id,
  });
  return sendSuccess(res, { id: program._id.toString() }, 'Training created', 201);
});

const updateProgram = asyncHandler(async (req, res) => {
  const program = await TrainingProgram.findById(req.params.id);
  if (!program) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  const allowed = ['title', 'description', 'language', 'mode', 'trainerName', 'schedule', 'durationMin', 'meetingLink', 'location', 'mandatoryForActivation', 'issueCertificate', 'status'];
  for (const key of allowed) if (req.body[key] !== undefined) program[key] = req.body[key];
  await program.save();
  return sendSuccess(res, { id: program._id.toString() }, 'Training updated');
});

// POST /api/admin/trainings/:id/lessons — create lesson (metadata + optional file).
const addLesson = asyncHandler(async (req, res) => {
  const program = await TrainingProgram.findById(req.params.id);
  if (!program) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  const { title, type, order, content, quiz } = req.body || {};
  if (!title || !['video', 'pdf', 'audio', 'text', 'quiz', 'acknowledgement'].includes(type)) return sendError(res, 400, 'Valid title and type are required', 'VALIDATION_ERROR');
  let finalContent = content;
  if (type === 'quiz' && quiz) finalContent = typeof quiz === 'string' ? quiz : JSON.stringify(quiz);
  const lesson = await TrainingLesson.create({
    program: program._id, title: title.trim(), type, order: Number(order) || 0, content: finalContent,
    fileName: req.file?.filename, originalName: req.file?.originalname, mimeType: req.file?.mimetype, sizeBytes: req.file?.size,
  });
  return sendSuccess(res, { id: lesson._id.toString() }, 'Lesson added', 201);
});

const listLessons = asyncHandler(async (req, res) => {
  const lessons = await TrainingLesson.find({ program: req.params.id }).sort({ order: 1 }).lean();
  return sendSuccess(res, lessons.map((l) => ({ id: l._id.toString(), title: l.title, type: l.type, order: l.order, content: l.content, originalName: l.originalName, uri: l.fileName ? `/api/files/${l._id}` : undefined })));
});

const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await TrainingLesson.findOneAndDelete({ _id: req.params.lessonId, program: req.params.id });
  if (!lesson) return sendError(res, 404, 'Lesson not found', 'NOT_FOUND');
  return sendSuccess(res, { deleted: true }, 'Lesson deleted');
});

// POST /api/admin/trainings/:id/assign — { userIds: [...] } or { all: true }
const assignTraining = asyncHandler(async (req, res) => {
  const program = await TrainingProgram.findById(req.params.id);
  if (!program) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  let users;
  const categories = Array.isArray(req.body.categories) ? req.body.categories.filter(Boolean) : [];
  if (req.body.all === true || req.body.all === 'true') {
    users = await User.find({ role: 'employee', isActive: true }).select('_id').lean();
  } else if (categories.length) {
    // Group assignment: employees whose staff categories match.
    const EmployeeProfile = require('../models/EmployeeProfile');
    const profiles = await EmployeeProfile.find({ categories: { $in: categories } }).select('user').lean();
    const ids = profiles.map((p) => p.user);
    users = await User.find({ _id: { $in: ids }, role: 'employee', isActive: true }).select('_id').lean();
  } else {
    const ids = Array.isArray(req.body.userIds) ? req.body.userIds : [];
    users = await User.find({ _id: { $in: ids }, role: 'employee' }).select('_id').lean();
  }
  let created = 0;
  for (const u of users) {
    const existed = await TrainingAssignment.exists({ program: program._id, user: u._id });
    await TrainingAssignment.findOneAndUpdate(
      { program: program._id, user: u._id },
      { $setOnInsert: { program: program._id, user: u._id, status: 'assigned' } },
      { upsert: true },
    );
    created++;
    if (!existed) {
      await notify(u._id, {
        type: 'training_assigned',
        title: `New training assigned: ${program.title}`,
        titleHi: `नया प्रशिक्षण असाइन: ${program.title}`,
        body: `${program.title}${program.trainerName ? ` with ${program.trainerName}` : ''}${program.schedule ? ` — ${program.schedule}` : ''}. Open the Training section to start.`,
        bodyHi: `${program.title} असाइन किया गया है। शुरू करने के लिए Training सेक्शन खोलें।`,
        link: '/employee-training',
      });
    }
  }
  return sendSuccess(res, { assigned: created }, 'Training assigned');
});

// GET /api/admin/trainings/:id/progress — per-employee progress.
const trainingProgress = asyncHandler(async (req, res) => {
  const items = await TrainingAssignment.find({ program: req.params.id }).populate('user', 'name mobile email').sort({ createdAt: -1 }).lean();
  const lessonCount = await TrainingLesson.countDocuments({ program: req.params.id });
  return sendSuccess(res, items.map((a) => ({
    id: a._id.toString(),
    employee: a.user?.name || '—', mobile: a.user?.mobile, email: a.user?.email,
    status: a.status, completedLessons: (a.completedLessonIds || []).length, totalLessons: lessonCount,
    quizScore: a.quizScore, attendance: a.attendance, certificateIssued: a.certificateIssued, completedAt: a.completedAt,
  })));
});

// PATCH /api/admin/trainings/assignments/:id — attendance / status override.
const reviewAssignment = asyncHandler(async (req, res) => {
  const a = await TrainingAssignment.findById(req.params.id);
  if (!a) return sendError(res, 404, 'Assignment not found', 'NOT_FOUND');
  if (req.body.attendance && ['present', 'absent'].includes(req.body.attendance)) a.attendance = req.body.attendance;
  if (req.body.status && ['assigned', 'in_progress', 'assessment_pending', 'completed', 'failed'].includes(req.body.status)) a.status = req.body.status;
  await a.save();
  return sendSuccess(res, { status: a.status, attendance: a.attendance }, 'Assignment updated');
});

// GET /api/admin/trainings/:id/report — completion report rows (JSON; client exports CSV).
const trainingReport = asyncHandler(async (req, res) => {
  const program = await TrainingProgram.findById(req.params.id).lean();
  if (!program) return sendError(res, 404, 'Training not found', 'NOT_FOUND');
  const items = await TrainingAssignment.find({ program: req.params.id }).populate('user', 'name mobile email').sort({ completedAt: -1, createdAt: -1 }).lean();
  const lessonCount = await TrainingLesson.countDocuments({ program: req.params.id });
  return sendSuccess(res, {
    program: { title: program.title, mode: program.mode, language: program.language, trainerName: program.trainerName, schedule: program.schedule, mandatoryForActivation: program.mandatoryForActivation },
    generatedAt: new Date().toISOString(),
    rows: items.map((a) => ({
      employee: a.user?.name || '', mobile: a.user?.mobile || '', email: a.user?.email || '',
      status: a.status, lessonsCompleted: (a.completedLessonIds || []).length, totalLessons: lessonCount,
      quizScore: a.quizScore ?? '', attendance: a.attendance || '', certificateIssued: a.certificateIssued ? 'yes' : 'no',
      assignedAt: a.createdAt, completedAt: a.completedAt || '',
    })),
  });
});

// GET /api/employee/trainings/:id/certificate — certificate data for completed training.
const myCertificate = asyncHandler(async (req, res) => {
  const assignment = await TrainingAssignment.findOne({ _id: req.params.id, user: req.user._id }).populate('program').populate('user', 'name');
  if (!assignment || !assignment.certificateIssued) return sendError(res, 404, 'Certificate not available', 'NOT_FOUND');
  return sendSuccess(res, {
    certificateId: assignment._id.toString(),
    employeeName: assignment.user?.name || '',
    programTitle: assignment.program?.title || '',
    completedAt: assignment.completedAt,
    quizScore: assignment.quizScore,
  });
});

// Serve lesson files (auth required).
const serveLessonFile = asyncHandler(async (req, res) => {
  const lesson = await TrainingLesson.findById(req.params.id);
  if (!lesson || !lesson.fileName) return sendError(res, 404, 'File not found', 'NOT_FOUND');
  const filePath = path.join(__dirname, '..', '..', 'uploads', path.basename(lesson.fileName));
  if (!fs.existsSync(filePath)) return sendError(res, 404, 'File not found', 'NOT_FOUND');
  return res.sendFile(filePath);
});

module.exports = {
  listMyTrainings, getMyTraining, completeLesson, completeTraining,
  listPrograms, createProgram, updateProgram, addLesson, listLessons, deleteLesson,
  assignTraining, trainingProgress, reviewAssignment, serveLessonFile, trainingReport, myCertificate,
};
