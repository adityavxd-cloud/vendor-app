const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const OtpToken = require('../models/OtpToken');
const mailService = require('./mailService');

const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds between resends
const MAX_ATTEMPTS = 5;

function generateCode() {
  return String(crypto.randomInt(100000, 999999));
}

function otpTtlMs() {
  return env.otpTtlMinutes * 60 * 1000;
}

function otpEmailHtml(code, purpose, ttlMinutes) {
  const title = purpose === 'signup' ? 'Verify your Swift Secretary account' : 'Your Swift Secretary login code';
  return `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:480px;margin:0 auto;padding:32px 16px;">
    <div style="background:#0A2540;border-radius:16px 16px 0 0;padding:24px;text-align:center;">
      <div style="color:#ffffff;font-size:22px;font-weight:800;letter-spacing:1px;">SWIFT SECRETARY</div>
      <div style="color:#7FB3E8;font-size:12px;margin-top:4px;">Secure Verification</div>
    </div>
    <div style="background:#ffffff;padding:32px 24px;border-radius:0 0 16px 16px;border:1px solid #e6e9f0;border-top:none;">
      <h2 style="margin:0 0 8px;color:#0A2540;font-size:18px;">${title}</h2>
      <p style="margin:0 0 24px;color:#5b6472;font-size:14px;line-height:1.5;">Use the verification code below to continue. It is valid for <strong>${ttlMinutes} minutes</strong>.</p>
      <div style="background:#f0f4fa;border-radius:12px;padding:20px;text-align:center;letter-spacing:8px;font-size:32px;font-weight:800;color:#0A2540;">${code}</div>
      <p style="margin:24px 0 0;color:#8a93a3;font-size:12px;line-height:1.6;">If you did not request this code, you can safely ignore this email. Never share this code with anyone.</p>
    </div>
    <p style="text-align:center;color:#8a93a3;font-size:11px;margin-top:16px;">Swift Secretary &bull; Secure OTP Delivery</p>
  </div>
</body></html>`;
}

async function deliverOtp({ channel, identifier, purpose, code }) {
  if (channel === 'email' && mailService.isEmailConfigured()) {
    const title = purpose === 'signup' ? 'Verify your Swift Secretary account' : 'Your Swift Secretary login code';
    await mailService.sendEmail({
      to: identifier,
      subject: `${code} is your Swift Secretary verification code`,
      text: `Your verification code is ${code}. It expires in ${env.otpTtlMinutes} minutes. If you did not request this, ignore this email.`,
      html: otpEmailHtml(code, purpose, env.otpTtlMinutes),
    });
    return true;
  }
  if (env.otpProvider === 'webhook' && env.otpWebhookUrl) {
    const response = await fetch(env.otpWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel, identifier, purpose, code }),
    });
    if (!response.ok) throw new Error(`OTP provider responded ${response.status}`);
    return true;
  }
  throw new Error('OTP delivery is not configured');
}

function notConfiguredError() {
  const error = new Error('OTP delivery is not configured on the server');
  error.code = 'OTP_NOT_CONFIGURED';
  error.statusCode = 503;
  return error;
}

async function canDeliver(channel) {
  if (channel === 'email') return mailService.isEmailConfigured();
  return env.otpProvider !== 'none' && Boolean(env.otpWebhookUrl);
}

// Creates a new OTP record and attempts delivery.
// In development, when no provider is configured, the code is returned as
// `devCode` so the flow can be tested without a real gateway.
async function issueOtp({ channel, identifier, purpose }) {
  const deliverable = await canDeliver(channel);
  if (!deliverable && !env.isDev) throw notConfiguredError();

  await OtpToken.updateMany(
    { identifier, purpose, consumedAt: null },
    { $set: { consumedAt: new Date() } },
  );

  const code = generateCode();
  const codeHash = await bcrypt.hash(code, 10);
  const record = await OtpToken.create({
    identifier,
    channel,
    purpose,
    codeHash,
    expiresAt: new Date(Date.now() + otpTtlMs()),
  });

  const challengeId = record._id.toString();
  if (deliverable) {
    try {
      await deliverOtp({ channel, identifier, purpose, code });
    } catch (error) {
      record.consumedAt = new Date();
      await record.save();
      throw error;
    }
    // In development also surface the code so demos work even when the
    // destination mailbox is unreachable; production never returns it.
    return { sent: true, challengeId, expiresInMinutes: env.otpTtlMinutes, devCode: env.isDev ? code : undefined };
  }
  // Development fallback: no provider configured.
  return { sent: true, challengeId, expiresInMinutes: env.otpTtlMinutes, devCode: code };
}

async function sendOtp(params) {
  return issueOtp(params);
}

async function verifyByChallenge(challengeId, code) {
  if (!/^[a-f\d]{24}$/i.test(String(challengeId))) return { valid: false, reason: 'INVALID_CHALLENGE' };
  const record = await OtpToken.findById(challengeId);
  if (!record || record.consumedAt) return { valid: false, reason: 'NO_OTP_REQUESTED' };
  if (record.expiresAt < new Date()) return { valid: false, reason: 'OTP_EXPIRED' };
  if (record.attempts >= MAX_ATTEMPTS) return { valid: false, reason: 'TOO_MANY_ATTEMPTS' };

  const matches = await bcrypt.compare(String(code), record.codeHash);
  if (!matches) {
    record.attempts += 1;
    await record.save();
    return { valid: false, reason: 'INVALID_OTP' };
  }
  record.consumedAt = new Date();
  await record.save();
  return { valid: true, identifier: record.identifier, channel: record.channel, purpose: record.purpose };
}

async function resendOtp(challengeId) {
  const record = await OtpToken.findById(challengeId);
  if (!record) {
    const error = new Error('OTP challenge not found');
    error.statusCode = 404;
    throw error;
  }
  const elapsed = Date.now() - new Date(record.createdAt).getTime();
  if (elapsed < RESEND_COOLDOWN_MS) {
    const error = new Error('Please wait before requesting another OTP');
    error.code = 'RESEND_COOLDOWN';
    error.statusCode = 429;
    error.retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
    throw error;
  }
  return issueOtp({ channel: record.channel, identifier: record.identifier, purpose: record.purpose });
}

// Legacy identifier-based verification kept for non-login purposes.
async function verifyOtp({ identifier, purpose, code }) {
  const record = await OtpToken.findOne({ identifier, purpose, consumedAt: null }).sort({ createdAt: -1 });
  if (!record) return { valid: false, reason: 'NO_OTP_REQUESTED' };
  if (record.expiresAt < new Date()) return { valid: false, reason: 'OTP_EXPIRED' };
  if (record.attempts >= MAX_ATTEMPTS) return { valid: false, reason: 'TOO_MANY_ATTEMPTS' };

  const matches = await bcrypt.compare(String(code), record.codeHash);
  if (!matches) {
    record.attempts += 1;
    await record.save();
    return { valid: false, reason: 'INVALID_OTP' };
  }
  record.consumedAt = new Date();
  await record.save();
  return { valid: true, identifier: record.identifier, channel: record.channel, purpose: record.purpose };
}

module.exports = { sendOtp, verifyOtp, verifyByChallenge, resendOtp, isConfigured: canDeliver };
