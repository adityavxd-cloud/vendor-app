const { body } = require('express-validator');
const User = require('../models/User');
const VendorProfile = require('../models/VendorProfile');
const { signToken, authRequired } = require('../middleware/auth');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../utils/asyncHandler');
const env = require('../config/env');
const { maskEmail } = require('../utils/mask');
const otpService = require('../services/otpService');
const mailService = require('../services/mailService');

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signupValidation = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required'),
  body('mobile').optional({ nullable: true }).matches(MOBILE_REGEX).withMessage('Valid 10-digit mobile number is required'),
  body('email').optional({ nullable: true }).isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
  body().custom((value) => {
    if (!value.mobile && !value.email) throw new Error('Mobile number or email is required');
    return true;
  }),
];

const loginValidation = [
  body('password').isLength({ min: 1 }).withMessage('Password is required'),
  body().custom((value) => {
    const mobile = value.mobile || '';
    const email = value.email || '';
    if (!mobile && !email) throw new Error('Mobile number or email is required');
    if (mobile && !MOBILE_REGEX.test(mobile)) throw new Error('Valid 10-digit mobile number is required');
    if (email && !EMAIL_REGEX.test(email)) throw new Error('Valid email is required');
    return true;
  }),
];

function authPayload(user, token) {
  return {
    user: user.toSafeJSON(),
    token,
    // Frontend AuthUser shape compatibility
    sessionToken: token,
  };
}

const signup = asyncHandler(async (req, res) => {
  const { name, mobile, email, password } = req.body;
  const normalizedMobile = mobile || undefined;
  const normalizedEmail = email ? email.toLowerCase() : undefined;

  if (normalizedMobile) {
    const exists = await User.findOne({ mobile: normalizedMobile });
    if (exists) return sendError(res, 409, 'An account with this mobile number already exists', 'DUPLICATE_MOBILE');
  }
  if (normalizedEmail) {
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) return sendError(res, 409, 'An account with this email already exists', 'DUPLICATE_EMAIL');
  }

  const user = await User.create({
    name,
    mobile: normalizedMobile,
    email: normalizedEmail,
    passwordHash: password, // hashed by pre-save hook
  });
  await VendorProfile.create({ user: user._id });

  const token = signToken(user);
  return sendSuccess(res, authPayload(user, token), 'Account created successfully', 201);
});

// Step 1 of login: verify email+password, then email a 6-digit OTP and return
// a challengeId. NO JWT is issued at this stage.
const login = asyncHandler(async (req, res) => {
  const { mobile, email, password } = req.body;
  const query = mobile ? { mobile } : { email: (email || '').toLowerCase() };
  const user = await User.findOne(query).select('+passwordHash');
  if (!user || !user.isActive) return sendError(res, 401, 'Invalid credentials', 'INVALID_CREDENTIALS');

  const matches = await user.comparePassword(password);
  if (!matches) return sendError(res, 401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  if (!user.email) return sendError(res, 400, 'No email address registered for this account', 'EMAIL_REQUIRED');

  try {
    const otp = await otpService.sendOtp({ channel: 'email', identifier: user.email.toLowerCase(), purpose: 'login' });
    return sendSuccess(res, {
      challengeId: otp.challengeId,
      expiresInMinutes: otp.expiresInMinutes,
      maskedEmail: maskEmail(user.email),
      devOtp: otp.devCode, // present only in development without an email provider
    }, 'Verification code sent to your email');
  } catch (error) {
    if (error.code === 'OTP_NOT_CONFIGURED') {
      return sendError(res, 503, error.message, 'OTP_NOT_CONFIGURED');
    }
    throw error;
  }
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user.toSafeJSON() });
});

const logout = asyncHandler(async (req, res) => {
  // JWT is stateless; the client discards the token. Endpoint exists for parity/audit.
  return sendSuccess(res, { loggedOut: true }, 'Logged out successfully');
});

const sendOtp = asyncHandler(async (req, res) => {
  const { channel, identifier, purpose = 'login' } = req.body;
  // Passwordless OTP login is disabled: login OTPs are only issued by
  // POST /auth/login after password verification.
  if (purpose === 'login') {
    return sendError(res, 400, 'OTP login requires password verification first', 'PASSWORD_REQUIRED');
  }
  const normalized = channel === 'email' ? (identifier || '').toLowerCase() : identifier;
  try {
    const otp = await otpService.sendOtp({ channel, identifier: normalized, purpose });
    return sendSuccess(res, {
      sent: otp.sent,
      challengeId: otp.challengeId,
      expiresInMinutes: otp.expiresInMinutes,
      devOtp: otp.devCode,
    }, 'OTP sent successfully');
  } catch (error) {
    if (error.code === 'OTP_NOT_CONFIGURED') {
      return sendError(res, 503, error.message, 'OTP_NOT_CONFIGURED');
    }
    throw error;
  }
});

const OTP_ERROR_MESSAGES = {
  NO_OTP_REQUESTED: 'No OTP was requested for this identifier',
  OTP_EXPIRED: 'OTP has expired. Please request a new one',
  TOO_MANY_ATTEMPTS: 'Too many attempts. Please request a new OTP',
  INVALID_OTP: 'Invalid OTP',
  INVALID_CHALLENGE: 'Invalid verification challenge',
};

// Step 3 of login: verify challengeId + OTP, then issue the JWT.
const verifyOtp = asyncHandler(async (req, res) => {
  const { challengeId, channel, identifier, purpose = 'login', otp } = req.body;

  if (challengeId) {
    const result = await otpService.verifyByChallenge(challengeId, otp);
    if (!result.valid) {
      return sendError(res, 400, OTP_ERROR_MESSAGES[result.reason] || 'OTP verification failed', result.reason);
    }
    if (result.purpose !== 'login') {
      return sendSuccess(res, { verified: true }, 'OTP verified');
    }
    const user = await User.findOne({ email: result.identifier.toLowerCase() });
    if (!user || !user.isActive) return sendError(res, 401, 'Account not found', 'INVALID_CREDENTIALS');
    const token = signToken(user);
    return sendSuccess(res, { ...authPayload(user, token), verified: true }, 'Login successful');
  }

  if (purpose === 'login') {
    return sendError(res, 400, 'OTP login requires password verification first', 'PASSWORD_REQUIRED');
  }
  const normalized = channel === 'email' ? (identifier || '').toLowerCase() : identifier;
  const result = await otpService.verifyOtp({ identifier: normalized, purpose, code: otp });
  if (!result.valid) {
    return sendError(res, 400, OTP_ERROR_MESSAGES[result.reason] || 'OTP verification failed', result.reason);
  }

  if (purpose === 'login') {
    const query = channel === 'email' ? { email: normalized } : { mobile: normalized };
    const user = await User.findOne(query);
    if (!user || !user.isActive) return sendError(res, 401, 'No account found for this identifier', 'INVALID_CREDENTIALS');
    const token = signToken(user);
    return sendSuccess(res, { ...authPayload(user, token), verified: true }, 'OTP verified');
  }

  return sendSuccess(res, { verified: true }, 'OTP verified');
});

const resendOtp = asyncHandler(async (req, res) => {
  const { challengeId } = req.body;
  try {
    const result = await otpService.resendOtp(challengeId);
    return sendSuccess(res, {
      challengeId: result.challengeId,
      expiresInMinutes: result.expiresInMinutes,
      devOtp: result.devCode,
    }, 'A new verification code has been sent');
  } catch (error) {
    if (error.code === 'RESEND_COOLDOWN') {
      return sendError(res, 429, error.message, 'RESEND_COOLDOWN');
    }
    if (error.statusCode === 404) return sendError(res, 404, error.message, 'NOT_FOUND');
    if (error.code === 'OTP_NOT_CONFIGURED') {
      return sendError(res, 503, error.message, 'OTP_NOT_CONFIGURED');
    }
    throw error;
  }
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  try {
    const result = await mailService.requestPasswordReset(email.toLowerCase());
    return sendSuccess(res, result, 'If an account exists for this email, a reset link has been sent');
  } catch (error) {
    if (error.code === 'EMAIL_NOT_CONFIGURED' && !env.isDev) {
      return sendError(res, 503, error.message, 'EMAIL_NOT_CONFIGURED');
    }
    throw error;
  }
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const result = await mailService.resetPassword(token, password);
  return sendSuccess(res, result, 'Password updated successfully');
});

module.exports = {
  signupValidation,
  loginValidation,
  signup,
  login,
  me,
  logout,
  sendOtp,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  authRequired,
};
