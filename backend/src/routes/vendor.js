const express = require('express');
const vendor = require('../controllers/vendorController');
const { authRequired } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.use(authRequired);

router.get('/profile', vendor.getProfile);
router.put('/profile', vendor.updateProfileValidation, validate, vendor.updateProfile);
router.put('/service-areas', vendor.updateServiceAreas);
router.post('/profile/photo', upload.single('photo'), vendor.uploadProfilePhoto);
router.post('/documents', upload.single('document'), vendor.uploadDocument);

module.exports = router;
