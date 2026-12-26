const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-api-tests';
process.env.OTP_PROVIDER = 'none';
process.env.EMAIL_PROVIDER = 'none';

let mongo;
let app;
let request;
let token;
let userId;

const vendorPayload = {
  fullName: 'Test Vendor',
  dateOfBirth: '1990-01-01',
  mobileNumber: '9876543210',
  emailAddress: 'vendor@test.com',
  houseNumber: '12',
  street: 'Main Road',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001',
  panNumber: 'ABCDE1234F',
  aadhaarNumber: '123456789012',
  accountHolderName: 'Test Vendor',
  accountNumber: '12345678901234',
  ifscCode: 'HDFC0001234',
  bankName: 'HDFC Bank',
  workExperience: '3 years',
  skills: ['wiring'],
  previousWorkDetails: 'Freelance',
  professionalDescription: 'Experienced electrician with 3 years of work',
  services: ['electrician', 'plumber'],
  serviceAreas: [
    {
      label: 'Andheri',
      city: 'Mumbai',
      state: 'Maharashtra',
      locality: 'Andheri West',
      pincode: '400053',
      country: 'India',
      coordinates: { latitude: 19.1364, longitude: 72.8296 },
      source: 'gps',
      radiusKm: 10,
      isPrimary: true,
    },
  ],
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('swift_secretary_test');
  // env.js is required lazily by app modules; set URI before requiring app.
  const { connectDatabase } = require('../src/config/db');
  await connectDatabase();
  const { seedServices } = require('../src/services/seedServices');
  await seedServices();
  app = require('../src/app');
  request = require('supertest');
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('GET /api/health', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

// Full signup flow: send OTP → verify → signupToken → create account.
async function signupWithOtp({ name = 'Test Vendor', mobile = '9876543210', email = 'vendor@test.com', password = 'Secret@123' } = {}) {
  const sent = await request(app)
    .post('/api/auth/send-otp')
    .send({ channel: 'email', identifier: email, purpose: 'signup' });
  assert.equal(sent.status, 200);
  const { challengeId, devOtp } = sent.body.data;
  const verified = await request(app)
    .post('/api/auth/verify-otp')
    .send({ challengeId, otp: devOtp });
  assert.equal(verified.status, 200);
  const { signupToken } = verified.body.data;
  assert.ok(signupToken, 'signup OTP verification must return a signupToken');
  return request(app)
    .post('/api/auth/signup')
    .send({ name, mobile, email, password, signupToken });
}

test('POST /api/auth/signup rejects account creation without OTP verification', async () => {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Test Vendor', mobile: '9876543210', email: 'vendor@test.com', password: 'Secret@123' });
  assert.equal(res.status, 403);
  assert.equal(res.body.code, 'OTP_VERIFICATION_REQUIRED');
});

test('POST /api/auth/signup creates vendor account after OTP verification', async () => {
  const res = await signupWithOtp();
  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.ok(res.body.data.token);
  assert.equal(res.body.data.user.mobile, '9876543210');
  token = res.body.data.token;
  userId = res.body.data.user.id;
});

test('POST /api/auth/signup rejects signupToken bound to a different email', async () => {
  const sent = await request(app)
    .post('/api/auth/send-otp')
    .send({ channel: 'email', identifier: 'attacker@test.com', purpose: 'signup' });
  const { challengeId, devOtp } = sent.body.data;
  const verified = await request(app)
    .post('/api/auth/verify-otp')
    .send({ challengeId, otp: devOtp });
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Attacker', mobile: '9000000001', email: 'victim@test.com', password: 'Secret@123', signupToken: verified.body.data.signupToken });
  assert.equal(res.status, 403);
});

test('POST /api/auth/signup rejects duplicate mobile', async () => {
  const res = await signupWithOtp({ name: 'Other', mobile: '9876543210', email: 'other@test.com' });
  assert.equal(res.status, 409);
});

test('POST /api/auth/login returns OTP challenge, not a token', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ mobile: '9876543210', password: 'Secret@123' });
  assert.equal(res.status, 200);
  assert.ok(res.body.data.challengeId);
  assert.ok(!res.body.data.token, 'login must not issue a JWT before OTP verification');
  assert.ok(res.body.data.devOtp, 'dev environment should return devOtp');
});

test('POST /api/auth/login rejects wrong password', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ mobile: '9876543210', password: 'WrongPass1' });
  assert.equal(res.status, 401);
});

test('POST /api/auth/verify-otp issues JWT only after correct OTP', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'vendor@test.com', password: 'Secret@123' });
  assert.equal(login.status, 200);
  const { challengeId, devOtp } = login.body.data;

  const wrong = await request(app)
    .post('/api/auth/verify-otp')
    .send({ challengeId, otp: '000000' });
  assert.equal(wrong.status, 400);

  const ok = await request(app)
    .post('/api/auth/verify-otp')
    .send({ challengeId, otp: devOtp });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.data.token);

  // OTP is single-use
  const reuse = await request(app)
    .post('/api/auth/verify-otp')
    .send({ challengeId, otp: devOtp });
  assert.equal(reuse.status, 400);
});

test('POST /api/auth/resend-otp enforces cooldown then issues new challenge', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'vendor@test.com', password: 'Secret@123' });
  const { challengeId } = login.body.data;

  const cooldown = await request(app)
    .post('/api/auth/resend-otp')
    .send({ challengeId });
  assert.equal(cooldown.status, 429);

  // Simulate cooldown elapsed (native driver bypasses mongoose timestamps)
  const OtpToken = require('../src/models/OtpToken');
  await OtpToken.collection.updateOne({ _id: new (require('mongoose').Types.ObjectId)(challengeId) }, { $set: { createdAt: new Date(Date.now() - 120000) } });

  const resend = await request(app)
    .post('/api/auth/resend-otp')
    .send({ challengeId });
  assert.equal(resend.status, 200);
  assert.ok(resend.body.data.challengeId);
  assert.notEqual(resend.body.data.challengeId, challengeId);
  assert.ok(resend.body.data.devOtp);
});

test('GET /api/auth/me requires auth and returns user', async () => {
  const unauth = await request(app).get('/api/auth/me');
  assert.equal(unauth.status, 401);
  const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.user.id, userId);
});

test('POST /api/auth/send-otp rejects passwordless login OTP', async () => {
  const res = await request(app)
    .post('/api/auth/send-otp')
    .send({ channel: 'sms', identifier: '9876543210', purpose: 'login' });
  assert.equal(res.status, 400);
  assert.equal(res.body.code, 'PASSWORD_REQUIRED');
});

test('POST /api/auth/send-otp issues dev OTP for signup purpose', async () => {
  const res = await request(app)
    .post('/api/auth/send-otp')
    .send({ channel: 'email', identifier: 'newvendor@test.com', purpose: 'signup' });
  assert.equal(res.status, 200);
  assert.ok(res.body.data.challengeId);
  assert.ok(res.body.data.devOtp);
});

test('POST /api/auth/forgot-password returns dev reset token in development', async () => {
  const res = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'vendor@test.com' });
  assert.equal(res.status, 200);
  assert.ok(res.body.data.devResetToken);
});

test('POST /api/auth/reset-password resets password with valid token', async () => {
  const forgot = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'vendor@test.com' });
  const resetToken = forgot.body.data.devResetToken;
  const res = await request(app)
    .post('/api/auth/reset-password')
    .send({ token: resetToken, password: 'NewSecret@123' });
  assert.equal(res.status, 200);
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'vendor@test.com', password: 'NewSecret@123' });
  assert.equal(login.status, 200);
  // restore original password for later tests
  const forgot2 = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email: 'vendor@test.com' });
  await request(app)
    .post('/api/auth/reset-password')
    .send({ token: forgot2.body.data.devResetToken, password: 'Secret@123' });
});

test('GET /api/vendor/profile returns masked sensitive fields', async () => {
  await request(app).put('/api/vendor/profile').set('Authorization', `Bearer ${token}`).send(vendorPayload);
  const res = await request(app).get('/api/vendor/profile').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 200);
  const profile = res.body.data;
  assert.equal(profile.fullName, 'Test Vendor');
  assert.ok(profile.panNumber.includes('*'), 'PAN must be masked');
  assert.ok(profile.aadhaarNumber.includes('X'), 'Aadhaar must be masked');
  assert.ok(profile.accountNumber.startsWith('X'), 'Account must be masked');
  assert.equal(profile.services.length, 2);
  assert.equal(profile.serviceAreas.length, 1);
});

test('PUT /api/vendor/profile ignores masked sensitive values', async () => {
  const res = await request(app)
    .put('/api/vendor/profile')
    .set('Authorization', `Bearer ${token}`)
    .send({ fullName: 'Updated Vendor', panNumber: 'ABCDE****F', accountNumber: 'XXXX9012' });
  assert.equal(res.status, 200);
  const get = await request(app).get('/api/vendor/profile').set('Authorization', `Bearer ${token}`);
  assert.equal(get.body.data.fullName, 'Updated Vendor');
});

test('GET /api/services lists the 8 categories', async () => {
  const res = await request(app).get('/api/services');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.length, 8);
});

test('PUT /api/services/mine updates selected services', async () => {
  const res = await request(app)
    .put('/api/services/mine')
    .set('Authorization', `Bearer ${token}`)
    .send({ serviceIds: ['carpenter', 'barber', 'nonexistent'] });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.sort(), ['barber', 'carpenter']);
});

test('PUT /api/vendor/service-areas replaces areas', async () => {
  const res = await request(app)
    .put('/api/vendor/service-areas')
    .set('Authorization', `Bearer ${token}`)
    .send({ serviceAreas: [vendorPayload.serviceAreas[0], { ...vendorPayload.serviceAreas[0], city: 'Pune', pincode: '411001', isPrimary: false }] });
  assert.equal(res.status, 200);
});

test('PUT /api/location/current stores location only with consent', async () => {
  const noConsent = await request(app)
    .put('/api/location/current')
    .set('Authorization', `Bearer ${token}`)
    .send({ latitude: 19.07, longitude: 72.87, online: true, consent: false });
  assert.equal(noConsent.status, 200);
  assert.equal(noConsent.body.data.coordinates, null);

  const withConsent = await request(app)
    .put('/api/location/current')
    .set('Authorization', `Bearer ${token}`)
    .send({ latitude: 19.07, longitude: 72.87, online: true, consent: true });
  assert.equal(withConsent.status, 200);
  assert.equal(withConsent.body.data.coordinates.latitude, 19.07);

  const get = await request(app).get('/api/location/current').set('Authorization', `Bearer ${token}`);
  assert.equal(get.body.data.consent, true);
});

test('GET /api/dashboard/summary returns profile and stats', async () => {
  const res = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${token}`);
  assert.equal(res.status, 200);
  assert.ok(res.body.data.profile);
  assert.ok(res.body.data.bookingStats);
  assert.ok(Array.isArray(res.body.data.recentBookings));
});

test('Booking status update works for owned bookings', async () => {
  const VendorProfile = require('../src/models/VendorProfile');
  const Booking = require('../src/models/Booking');
  const profile = await VendorProfile.findOne({ user: userId });
  const booking = await Booking.create({
    vendor: profile._id,
    bookingRef: 'BK-TEST-1',
    customerName: 'Test Customer',
    serviceId: 'plumber',
    serviceName: 'Plumber',
    scheduledAt: new Date(),
    status: 'pending',
    amount: 500,
    address: 'Test address',
  });
  const res = await request(app)
    .patch(`/api/dashboard/bookings/${booking.bookingRef}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ status: 'accepted' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'accepted');
});

test('Protected routes reject missing token', async () => {
  for (const path of ['/api/vendor/profile', '/api/dashboard/summary', '/api/location/current', '/api/services/mine']) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, `${path} should require auth`);
  }
});
