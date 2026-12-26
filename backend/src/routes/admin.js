const express = require('express');
const rateLimit = require('express-rate-limit');
const admin = require('../controllers/adminController');
const training = require('../controllers/trainingController');
const services = require('../controllers/serviceController');
const questions = require('../controllers/questionController');
const { uploadTraining } = require('../middleware/upload');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();
const adminOnly = [authRequired, roleRequired('admin')];

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

router.use(adminOnly, adminLimiter);

router.get('/stats', admin.stats);
router.get('/employees', admin.listEmployees);
router.get('/employees/:id', admin.getEmployee);
router.get('/employees/:id/location', admin.getEmployeeLocation);
router.patch('/employees/:id/status', admin.updateStatus);
router.patch('/employees/:id/services', admin.updateEmployeeServices);
router.get('/attendance', admin.listAttendance);
router.post('/announcements', admin.sendAnnouncement);
router.get('/questions', questions.listQuestions);
router.post('/questions', questions.createQuestion);
router.put('/questions/:id', questions.updateQuestion);
router.delete('/questions/:id', questions.deleteQuestion);
router.post('/documents/:id/review', admin.reviewDocument);
router.post('/verifications/:id/review', admin.reviewVerification);
router.post('/media/:id/review', admin.reviewMedia);
router.get('/withdrawals', admin.listWithdrawals);
router.patch('/withdrawals/:id', admin.reviewWithdrawal);
router.get('/audit-logs', admin.auditLogs);

// Training management
router.get('/trainings', adminOnly, training.listPrograms);
router.post('/trainings', adminOnly, training.createProgram);
router.put('/trainings/:id', adminOnly, training.updateProgram);
router.post('/trainings/:id/lessons', adminOnly, uploadTraining.single('file'), training.addLesson);
router.get('/trainings/:id/lessons', adminOnly, training.listLessons);
router.delete('/trainings/:id/lessons/:lessonId', adminOnly, training.deleteLesson);
router.post('/trainings/:id/assign', adminOnly, training.assignTraining);
router.get('/trainings/:id/progress', adminOnly, training.trainingProgress);
router.get('/trainings/:id/report', adminOnly, training.trainingReport);
router.patch('/training-assignments/:id', adminOnly, training.reviewAssignment);

// Service catalog management
router.get('/services', adminOnly, services.listAllServices);
router.post('/services', adminOnly, services.createService);
router.put('/services/:id', adminOnly, services.updateService);
router.delete('/services/:id', adminOnly, services.deleteService);

module.exports = router;
