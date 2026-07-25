const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const { uploadLogo } = require('../../middleware/upload');
const ctrl = require('./settings.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.getHandler);
router.put('/', requireRole('admin'), ctrl.updateHandler);
router.post('/logo', requireRole('admin'), uploadLogo.single('logo'), ctrl.uploadLogoHandler);

module.exports = router;
