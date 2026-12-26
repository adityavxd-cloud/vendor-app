const app = require('./src/app');
const env = require('./src/config/env');
const { connectDatabase } = require('./src/config/db');
const { seedServices } = require('./src/services/seedServices');

async function main() {
  await connectDatabase();
  await seedServices();

  app.listen(env.port, () => {
    console.log(`Swift Secretary backend listening on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
    // eslint-disable-next-line global-require
    const { isEmailConfigured } = require('./src/services/mailService');
    if (isEmailConfigured()) {
      console.log('Email OTP: SMTP configured — real OTP emails will be sent');
    } else {
      console.warn('Email OTP: SMTP NOT configured — OTPs are returned as devOtp in API responses (development only). Set SMTP_HOST, SMTP_USER, SMTP_PASS in backend/.env');
    }
  });
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
