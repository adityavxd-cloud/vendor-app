const express = require('express');
const rateLimit = require('express-rate-limit');
const employee = require('../controllers/employeeController');
const training = require('../controllers/trainingController');
const notifications = require('../controllers/notificationController');
const questions = require('../controllers/questionController');
const { authRequired, roleRequired } = require('../middleware/auth');
const { upload, uploadMedia, uploadAudio } = require('../middleware/upload');

const router = express.Router();
const employeeOnly = [authRequired, roleRequired('employee', 'admin')];

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many uploads. Please try again later.' },
});

router.get('/profile', ...employeeOnly, employee.getProfile);
router.get('/profile/progress', ...employeeOnly, employee.getProgress);
router.put('/profile/draft', ...employeeOnly, employee.saveDraft);
router.post('/profile/submit', ...employeeOnly, employee.submitProfile);
router.put('/location', ...employeeOnly, employee.updateLocation);
router.get('/location', ...employeeOnly, employee.getLocation);

// Attendance
router.post('/attendance/check-in', ...employeeOnly, employee.checkIn);
router.post('/attendance/check-out', ...employeeOnly, employee.checkOut);
router.get('/attendance/today', ...employeeOnly, employee.attendanceToday);

router.get('/documents', ...employeeOnly, employee.listDocuments);
router.post('/documents', ...employeeOnly, uploadLimiter, upload.single('document'), employee.uploadDocument);
router.delete('/documents/:id', ...employeeOnly, employee.deleteDocument);

router.get('/media', ...employeeOnly, employee.listMedia);
router.post('/media', ...employeeOnly, uploadLimiter, uploadMedia.single('media'), employee.uploadMedia);
router.patch('/media/:id', ...employeeOnly, employee.updateMedia);
router.delete('/media/:id', ...employeeOnly, employee.deleteMedia);

router.get('/audio', ...employeeOnly, employee.listAudio);
router.post('/audio', ...employeeOnly, uploadLimiter, uploadAudio.single('audio'), employee.uploadAudio);
router.delete('/audio/:id', ...employeeOnly, employee.deleteAudio);

router.get('/withdrawals', ...employeeOnly, employee.listWithdrawals);
router.post('/withdrawals', ...employeeOnly, employee.requestWithdrawal);

// Training (employee view)
router.get('/trainings', ...employeeOnly, training.listMyTrainings);
router.get('/trainings/:id', ...employeeOnly, training.getMyTraining);
router.post('/trainings/:id/lessons/:lessonId/complete', ...employeeOnly, training.completeLesson);
router.post('/trainings/:id/complete', ...employeeOnly, training.completeTraining);
router.get('/trainings/:id/certificate', ...employeeOnly, training.myCertificate);
router.get('/training-files/:id', authRequired, training.serveLessonFile);

// Notifications
router.get('/questions', ...employeeOnly, questions.listActiveQuestions);
router.get('/notifications', ...employeeOnly, notifications.listNotifications);
router.post('/notifications/read-all', ...employeeOnly, notifications.markAllRead);
router.post('/notifications/:id/read', ...employeeOnly, notifications.markRead);

// Authenticated file download for employee-owned documents/media/audio.
router.get('/files/:id', authRequired, employee.serveEmployeeFile);

module.exports = router;
