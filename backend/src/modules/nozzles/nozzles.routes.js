const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./nozzles.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.listHandler);
router.get('/:id', ctrl.getHandler);
router.post('/', requireRole('admin'), ctrl.createHandler);
router.put('/:id', requireRole('admin'), ctrl.updateHandler);
router.delete('/:id', requireRole('admin'), ctrl.removeHandler);

module.exports = router;
