const Notification = require('../models/Notification');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');

const listNotifications = asyncHandler(async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  const unread = await Notification.countDocuments({ user: req.user._id, read: false });
  return sendSuccess(res, { notifications: items.map((n) => ({ ...n, id: n._id.toString() })), unread });
});

const markRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { $set: { read: true } });
  return sendSuccess(res, { read: true }, 'Marked as read');
});

const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  return sendSuccess(res, { read: true }, 'All notifications marked as read');
});

// Internal helper — used by other controllers/services.
async function notify(userId, { type = 'general', title, titleHi, body, bodyHi, link } = {}) {
  if (!userId || !title || !body) return null;
  return Notification.create({ user: userId, type, title, titleHi, body, bodyHi, link });
}

module.exports = { listNotifications, markRead, markAllRead, notify };
