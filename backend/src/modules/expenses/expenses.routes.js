const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./expenses.controller');

const router = express.Router();
router.use(authenticate, requireRole('admin', 'manager'));

router.get('/', ctrl.listHandler);
router.put('/:id', ctrl.updateHandler);
router.delete('/:id', ctrl.removeHandler);

module.exports = router;
