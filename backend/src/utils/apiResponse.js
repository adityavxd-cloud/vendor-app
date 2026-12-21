function sendSuccess(res, data, message, statusCode = 200) {
  return res.status(statusCode).json({ success: true, message: message || 'OK', data });
}

function sendError(res, statusCode, message, code) {
  const body = { success: false, message };
  if (code) body.code = code;
  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess, sendError };
