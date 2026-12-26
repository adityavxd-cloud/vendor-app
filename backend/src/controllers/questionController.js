const Question = require('../models/Question');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
const TYPES = ['text', 'multiline', 'number', 'choice'];

// GET /api/admin/questions — all questions incl. inactive, grouped by section.
const listQuestions = asyncHandler(async (_req, res) => {
  const items = await Question.find().sort({ section: 1, order: 1, createdAt: 1 }).lean();
  return sendSuccess(res, items.map((q) => ({ ...q, id: q._id.toString() })));
});

// POST /api/admin/questions
const createQuestion = asyncHandler(async (req, res) => {
  const { section, textEn, textHi, type, options, mandatory, order } = req.body || {};
  if (!SECTIONS.includes(section)) return sendError(res, 400, 'Valid section (A–K) is required', 'VALIDATION_ERROR');
  if (!textEn || !String(textEn).trim()) return sendError(res, 400, 'Question text (English) is required', 'VALIDATION_ERROR');
  const qType = TYPES.includes(type) ? type : 'text';
  if (qType === 'choice' && (!Array.isArray(options) || options.filter(Boolean).length < 2)) {
    return sendError(res, 400, 'Choice questions need at least 2 options', 'VALIDATION_ERROR');
  }
  const q = await Question.create({
    section,
    textEn: String(textEn).trim().slice(0, 500),
    textHi: String(textHi || '').trim().slice(0, 500),
    type: qType,
    options: qType === 'choice' ? options.map((o) => String(o).trim().slice(0, 120)).filter(Boolean) : [],
    mandatory: Boolean(mandatory),
    order: Number(order) || 0,
  });
  return sendSuccess(res, { id: q._id.toString() }, 'Question created', 201);
});

// PUT /api/admin/questions/:id
const updateQuestion = asyncHandler(async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return sendError(res, 404, 'Question not found', 'NOT_FOUND');
  const { section, textEn, textHi, type, options, mandatory, order, isActive } = req.body || {};
  if (section !== undefined) { if (!SECTIONS.includes(section)) return sendError(res, 400, 'Invalid section', 'VALIDATION_ERROR'); q.section = section; }
  if (textEn !== undefined) q.textEn = String(textEn).trim().slice(0, 500);
  if (textHi !== undefined) q.textHi = String(textHi).trim().slice(0, 500);
  if (type !== undefined) q.type = TYPES.includes(type) ? type : q.type;
  if (options !== undefined) q.options = Array.isArray(options) ? options.map((o) => String(o).trim().slice(0, 120)).filter(Boolean) : [];
  if (mandatory !== undefined) q.mandatory = Boolean(mandatory);
  if (order !== undefined) q.order = Number(order) || 0;
  if (isActive !== undefined) q.isActive = Boolean(isActive);
  await q.save();
  return sendSuccess(res, { id: q._id.toString() }, 'Question updated');
});

// DELETE /api/admin/questions/:id — soft delete.
const deleteQuestion = asyncHandler(async (req, res) => {
  const q = await Question.findByIdAndUpdate(req.params.id, { $set: { isActive: false } }, { new: true });
  if (!q) return sendError(res, 404, 'Question not found', 'NOT_FOUND');
  return sendSuccess(res, { id: q._id.toString(), isActive: false }, 'Question deactivated');
});

// GET /api/employee/questions — active questions for the onboarding form.
const listActiveQuestions = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.section && SECTIONS.includes(String(req.query.section).toUpperCase())) {
    filter.section = String(req.query.section).toUpperCase();
  }
  const items = await Question.find(filter).sort({ section: 1, order: 1, createdAt: 1 }).select('section textEn textHi type options mandatory order').lean();
  return sendSuccess(res, items.map((q) => ({ id: q._id.toString(), section: q.section, textEn: q.textEn, textHi: q.textHi, type: q.type, options: q.options, mandatory: q.mandatory, order: q.order })));
});

module.exports = { listQuestions, createQuestion, updateQuestion, deleteQuestion, listActiveQuestions };
