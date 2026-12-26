const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const auth = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again later.' },
});

router.post('/signup', authLimiter, auth.signupValidation, validate, auth.signup);
router.post('/register', authLimiter, auth.registerValidation, validate, auth.register);
router.post('/login-otp', authLimiter, auth.loginOtpValidation, validate, auth.loginOtp);
router.post('/login', authLimiter, auth.loginValidation, validate, auth.login);
router.post('/forgot-password', authLimiter, [body('email').trim().isEmail().withMessage('Valid email is required')], validate, auth.forgotPassword);
router.post('/reset-password', authLimiter, [
  body('token').isLength({ min: 10 }).withMessage('Reset token is required'),
  body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
], validate, auth.resetPassword);
router.post('/send-otp', authLimiter, [
  body('channel').isIn(['sms', 'email']).withMessage('channel must be sms or email'),
  body('identifier').trim().isLength({ min: 3 }).withMessage('identifier is required'),
  body('identifier').if((value, { req }) => req.body.channel === 'email').isEmail().withMessage('Valid email is required'),
  body('purpose').optional().isIn(['login', 'signup']),
], validate, auth.sendOtp);
router.post('/verify-otp', authLimiter, [
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  body('challengeId').optional().isLength({ min: 10 }),
  body('channel').optional().isIn(['sms', 'email']),
  body('identifier').optional().isLength({ min: 3 }),
  body('purpose').optional().isIn(['login', 'signup']),
], validate, auth.verifyOtp);
router.post('/resend-otp', authLimiter, [
  body('challengeId').isLength({ min: 10 }).withMessage('challengeId is required'),
], validate, auth.resendOtp);
router.post('/logout', authRequired, auth.logout);
router.get('/me', authRequired, auth.me);

module.exports = router;
