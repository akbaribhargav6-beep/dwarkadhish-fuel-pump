const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./logs.controller');

const router = express.Router();
router.use(authenticate, requireRole('admin'));

router.get('/', ctrl.listHandler);

module.exports = router;
