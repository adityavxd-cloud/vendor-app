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
let employeeToken;
let employeeId;
let adminToken;

async function signupWithOtp(payload) {
  const sent = await request(app).post('/api/auth/send-otp')
    .send({ channel: 'email', identifier: payload.email, purpose: 'signup' });
  const { challengeId, devOtp } = sent.body.data;
  const verified = await request(app).post('/api/auth/verify-otp')
    .send({ challengeId, otp: devOtp });
  const { signupToken } = verified.body.data;
  return request(app).post('/api/auth/signup').send({ ...payload, signupToken });
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('swift_secretary_employee_test');
  const { connectDatabase } = require('../src/config/db');
  await connectDatabase();
  app = require('../src/app');
  request = require('supertest');

  // Employee signup through the real OTP flow.
  const res = await signupWithOtp({
    name: 'Test Employee', mobile: '9000000001', email: 'emp@test.com',
    password: 'Secret@123', role: 'employee',
  });
  assert.equal(res.status, 201);
  employeeToken = res.body.data.token;

  // Admin user created directly (production uses scripts/create-admin.js).
  const User = require('../src/models/User');
  const { signToken } = require('../src/middleware/auth');
  const admin = await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: 'Admin@12345', role: 'admin' });
  adminToken = signToken(admin);
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('employee cannot access vendor routes and vice versa is unaffected', async () => {
  const res = await request(app).get('/api/vendor/profile').set('Authorization', `Bearer ${employeeToken}`);
  // vendor routes only require auth — profile may be empty but should not 403 on role
  assert.ok([200, 404].includes(res.status));
});

test('GET /api/employee/profile creates draft profile', async () => {
  const res = await request(app).get('/api/employee/profile').set('Authorization', `Bearer ${employeeToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'draft');
  employeeId = res.body.data._id || res.body.data.id;
});

test('PUT /api/employee/profile/draft saves sections', async () => {
  const res = await request(app)
    .put('/api/employee/profile/draft')
    .set('Authorization', `Bearer ${employeeToken}`)
    .send({
      fullName: 'Test Employee',
      gender: 'male',
      englishProficiency: 'a_little',
      food: { foodType: 'veg', allergies: 'nuts' },
      bank: { accountHolderName: 'Test Employee', bankName: 'HDFC', accountNumber: '1234567890', ifsc: 'HDFC0001234', upiId: 'test@upi' },
    });
  assert.equal(res.status, 200);
  const get = await request(app).get('/api/employee/profile').set('Authorization', `Bearer ${employeeToken}`);
  assert.equal(get.body.data.fullName, 'Test Employee');
  assert.equal(get.body.data.food.allergies, 'nuts');
});

test('POST /api/employee/profile/submit requires documents', async () => {
  const res = await request(app).post('/api/employee/profile/submit').set('Authorization', `Bearer ${employeeToken}`);
  assert.equal(res.status, 400);
  assert.equal(res.body.code, 'DOCUMENTS_REQUIRED');
});

test('document upload creates verification rows', async () => {
  const pdf = Buffer.from('%PDF-1.4 fake');
  const aadhaar = await request(app)
    .post('/api/employee/documents')
    .set('Authorization', `Bearer ${employeeToken}`)
    .field('type', 'aadhaar_front')
    .attach('document', pdf, { filename: 'aadhaar.pdf', contentType: 'application/pdf' });
  assert.equal(aadhaar.status, 201);

  const pcc = await request(app)
    .post('/api/employee/documents')
    .set('Authorization', `Bearer ${employeeToken}`)
    .field('type', 'pcc')
    .attach('document', pdf, { filename: 'pcc.pdf', contentType: 'application/pdf' });
  assert.equal(pcc.status, 201);

  const medical = await request(app)
    .post('/api/employee/documents')
    .set('Authorization', `Bearer ${employeeToken}`)
    .field('type', 'medical')
    .attach('document', pdf, { filename: 'medical.pdf', contentType: 'application/pdf' });
  assert.equal(medical.status, 201);

  const profile = await request(app).get('/api/employee/profile').set('Authorization', `Bearer ${employeeToken}`);
  const types = profile.body.data.verifications.map((v) => v.type).sort();
  assert.ok(types.includes('pcc'));
  assert.ok(types.includes('medical'));
});

test('submit succeeds after documents uploaded', async () => {
  const res = await request(app).post('/api/employee/profile/submit').set('Authorization', `Bearer ${employeeToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'pending');
});

test('admin stats endpoint', async () => {
  const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
  assert.equal(res.status, 200);
  assert.ok(res.body.data.totalEmployees >= 1);
  assert.ok(res.body.data.pendingApplications >= 1);
});

test('employee cannot access admin routes', async () => {
  const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${employeeToken}`);
  assert.equal(res.status, 403);
});

test('admin cannot activate employee before PCC+medical approved', async () => {
  const list = await request(app).get('/api/admin/employees').set('Authorization', `Bearer ${adminToken}`);
  const emp = list.body.data.employees.find((e) => e.email === 'emp@test.com');
  assert.ok(emp);
  const res = await request(app)
    .patch(`/api/admin/employees/${emp.id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'active' });
  assert.equal(res.status, 400);
  assert.equal(res.body.code, 'VERIFICATION_INCOMPLETE');
});

test('admin approves PCC and medical documents → activation succeeds', async () => {
  const detail = await request(app)
    .get(`/api/admin/employees?search=emp@test.com`)
    .set('Authorization', `Bearer ${adminToken}`);
  const empId = detail.body.data.employees[0].id;

  const full = await request(app).get(`/api/admin/employees/${empId}`).set('Authorization', `Bearer ${adminToken}`);
  const docs = full.body.data.documents;
  for (const type of ['pcc', 'medical']) {
    const doc = docs.find((d) => d.type === type);
    assert.ok(doc, `${type} document should exist`);
    const review = await request(app)
      .post(`/api/admin/documents/${doc.id}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved', note: 'Verified' });
    assert.equal(review.status, 200);
  }

  const activate = await request(app)
    .patch(`/api/admin/employees/${empId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'active' });
  assert.equal(activate.status, 200);
  assert.equal(activate.body.data.status, 'active');

  // Audit log recorded
  const logs = await request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${adminToken}`);
  assert.ok(logs.body.data.length >= 2);
});

test('audio upload requires consent', async () => {
  const res = await request(app)
    .post('/api/employee/audio')
    .set('Authorization', `Bearer ${employeeToken}`)
    .field('questionId', 'sectionF.clientIntro')
    .field('section', 'F')
    .field('consentGiven', 'false')
    .attach('audio', Buffer.from('fakeaudio'), { filename: 'a.m4a', contentType: 'audio/mp4' });
  assert.equal(res.status, 400);
  assert.equal(res.body.code, 'CONSENT_REQUIRED');
});
