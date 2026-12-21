const express = require('express');
const dashboard = require('../controllers/dashboardController');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.use(authRequired);
router.get('/summary', dashboard.getSummary);
router.get('/bookings', dashboard.listBookings);
router.patch('/bookings/:id', dashboard.updateBookingStatus);

module.exports = router;
