const { sendError } = require('../utils/apiResponse');
const env = require('../config/env');

// eslint-disable-next-line no-unused-vars
function notFoundHandler(req, res, _next) {
  sendError(res, 404, 'Route not found');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (err && err.name === 'MulterError') {
    return sendError(res, 400, err.message || 'File upload error');
  }
  if (err && err.name === 'ValidationError') {
    const first = err.errors ? Object.values(err.errors)[0] : null;
    return sendError(res, 400, first ? first.message : 'Validation failed');
  }
  if (err && err.name === 'CastError') {
    return sendError(res, 400, 'Invalid data format');
  }
  if (err && err.message && err.message.includes('Only JPG')) {
    return sendError(res, 400, err.message);
  }
  if (err && err.code === 'EMAIL_SEND_FAILED') {
    return sendError(res, 502, err.message);
  }
  console.error('Unhandled error:', err);
  const status = err.statusCode || 500;
  const message = env.isDev && err.message ? err.message : 'Internal server error';
  sendError(res, status, message);
}

module.exports = { notFoundHandler, errorHandler };
