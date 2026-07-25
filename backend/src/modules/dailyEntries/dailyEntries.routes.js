const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./dailyEntries.controller');

const router = express.Router();
router.use(authenticate);

router.get('/opening-meter', ctrl.openingMeterHandler);
router.get('/', ctrl.listHandler);
router.get('/:id', ctrl.getHandler);
router.post('/', requireRole('operator'), ctrl.createHandler);
router.put('/:id', requireRole('operator'), ctrl.updateHandler);
router.post('/:id/approve', requireRole('admin', 'manager'), ctrl.approveHandler);
router.post('/:id/reject', requireRole('admin', 'manager'), ctrl.rejectHandler);

module.exports = router;
