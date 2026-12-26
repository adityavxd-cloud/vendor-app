const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const env = require('../config/env');
const PasswordResetToken = require('../models/PasswordResetToken');
const User = require('../models/User');

const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

function isEmailConfigured() {
  return env.emailProvider === 'smtp' && env.smtp.host && env.smtp.user && env.smtp.pass;
}

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  if (!isEmailConfigured()) {
    const error = new Error('Email delivery is not configured on the server');
    error.code = 'EMAIL_NOT_CONFIGURED';
    error.statusCode = 503;
    throw error;
  }
  try {
    const info = await getTransporter().sendMail({ from: env.smtp.from, to, subject, text, html });
    return info;
  } catch (error) {
    // Surface a clean error without leaking SMTP credentials or message content.
    const wrapped = new Error(`Email delivery failed: ${error.message || 'SMTP error'}`);
    wrapped.code = 'EMAIL_SEND_FAILED';
    wrapped.statusCode = 502;
    throw wrapped;
  }
}

async function sendPasswordResetEmail(user, rawToken) {
  const resetUrl = `swiftsecretary://reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Swift Secretary password',
    text: `Use this link to reset your password (valid 30 minutes):\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
  });
}

async function requestPasswordReset(email) {
  const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
  // Always behave the same whether or not the account exists.
  if (!user) return { requested: true };

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = await bcrypt.hash(rawToken, 10);
  await PasswordResetToken.updateMany({ user: user._id, usedAt: null }, { $set: { usedAt: new Date() } });
  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });

  try {
    await sendPasswordResetEmail(user, rawToken);
  } catch (error) {
    if (env.isDev) {
      // In development, surface the token so the flow can be tested without SMTP.
      return { requested: true, devResetToken: rawToken };
    }
    throw error;
  }
  return { requested: true };
}

async function resetPassword(rawToken, newPassword) {
  const records = await PasswordResetToken.find({ usedAt: null }).sort({ createdAt: -1 });
  let matched = null;
  for (const record of records) {
    if (record.expiresAt < new Date()) continue;
    if (await bcrypt.compare(rawToken, record.tokenHash)) {
      matched = record;
      break;
    }
  }
  if (!matched) {
    const error = new Error('Invalid or expired reset token');
    error.statusCode = 400;
    throw error;
  }
  const user = await User.findById(matched.user);
  if (!user) {
    const error = new Error('Account not found');
    error.statusCode = 404;
    throw error;
  }
  user.passwordHash = newPassword; // pre-save hook hashes it
  await user.save();
  matched.usedAt = new Date();
  await matched.save();
  return { reset: true };
}

module.exports = { requestPasswordReset, resetPassword, isEmailConfigured, sendEmail };
