// Verifies SMTP configuration and optionally sends a real test email.
// Usage:
//   node scripts/test-smtp.js                      # verify connection + auth only
//   node scripts/test-smtp.js you@example.com      # also send a test email
// Requires SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM in backend/.env
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const nodemailer = require('nodemailer');

const { SMTP_HOST: host, SMTP_PORT: port, SMTP_USER: user, SMTP_PASS: pass, SMTP_FROM: from } = process.env;

if (!host || !user || !pass) {
  console.error('SMTP is NOT configured. Missing env vars in backend/.env:');
  if (!host) console.error('  - SMTP_HOST');
  if (!user) console.error('  - SMTP_USER');
  if (!pass) console.error('  - SMTP_PASS');
  console.error('\nExample (Gmail):');
  console.error('  SMTP_HOST=smtp.gmail.com');
  console.error('  SMTP_PORT=587');
  console.error('  SMTP_USER=you@gmail.com');
  console.error('  SMTP_PASS=<16-char Gmail App Password>');
  console.error('  SMTP_FROM="Swift Secretary <you@gmail.com>"');
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host,
  port: Number(port) || 587,
  secure: Number(port) === 465,
  auth: { user, pass },
});

(async () => {
  try {
    await transporter.verify();
    console.log(`SMTP connection + auth OK (${host}:${port || 587}, user: ${user})`);
  } catch (err) {
    console.error(`SMTP verify FAILED: ${err.code || ''} ${err.message}`);
    if (err.responseCode === 535 || /auth/i.test(err.message)) {
      console.error('→ Authentication rejected. For Gmail use a 16-character App Password, not your normal password.');
      console.error('  Generate one at https://myaccount.google.com/apppasswords (requires 2-Step Verification ON).');
    }
    process.exit(1);
  }

  const to = process.argv[2];
  if (to) {
    try {
      const info = await transporter.sendMail({
        from: from || user,
        to,
        subject: 'Swift Secretary — SMTP test',
        text: 'If you received this, SMTP delivery is working. OTP emails will arrive the same way (check spam/junk on first send).',
      });
      console.log(`Test email accepted by provider → ${to} (messageId: ${info.messageId})`);
      console.log('Check the inbox AND spam/junk folder. If nothing arrives within a few minutes, the provider accepted but may have filtered it.');
    } catch (err) {
      console.error(`Send FAILED: ${err.code || ''} ${err.message}`);
      process.exit(1);
    }
  }
})();
