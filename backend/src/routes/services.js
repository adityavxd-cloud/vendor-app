const express = require('express');
const services = require('../controllers/serviceController');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', services.listServices);
router.get('/mine', authRequired, services.getMyServices);
router.put('/mine', authRequired, services.updateMyServices);
router.get('/:id/reviews', services.listReviews);
router.post('/:id/reviews', authRequired, services.addReview);

module.exports = router;
