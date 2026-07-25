const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./dayBook.controller');

const router = express.Router();
router.use(authenticate, requireRole('admin', 'manager'));

router.get('/', ctrl.getHandler);

module.exports = router;
