const express = require('express');
const services = require('../controllers/serviceController');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', services.listServices);
router.get('/mine', authRequired, services.getMyServices);
router.put('/mine', authRequired, services.updateMyServices);

module.exports = router;
