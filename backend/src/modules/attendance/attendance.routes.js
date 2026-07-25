const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./attendance.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.listHandler);
router.get('/summary', requireRole('admin', 'manager'), ctrl.summaryHandler);

module.exports = router;
