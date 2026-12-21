const { validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array()[0];
    return sendError(res, 422, first.msg || 'Validation failed', 'VALIDATION_ERROR');
  }
  next();
}

module.exports = { validate };
