const express = require('express');
const location = require('../controllers/locationController');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.use(authRequired);
router.put('/current', location.updateLocationValidation, location.validate, location.updateCurrentLocation);
router.get('/current', location.getCurrentLocation);
router.put('/online-status', location.updateOnlineStatus);

module.exports = router;
