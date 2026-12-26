const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

const authRequired = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return sendError(res, 401, 'Authentication required', 'AUTH_REQUIRED');
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user || !user.isActive) return sendError(res, 401, 'Account not found or disabled', 'AUTH_REQUIRED');
    req.user = user;
    req.authToken = token;
    next();
  } catch {
    return sendError(res, 401, 'Invalid or expired session', 'AUTH_REQUIRED');
  }
});

const roleRequired = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return sendError(res, 403, 'Insufficient permissions', 'FORBIDDEN');
  }
  next();
};

module.exports = { signToken, authRequired, roleRequired };
