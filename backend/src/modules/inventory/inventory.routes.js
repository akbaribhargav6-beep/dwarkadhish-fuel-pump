const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./inventory.controller');

const router = express.Router();
router.use(authenticate);

router.get('/transactions', ctrl.transactionsHandler);
router.get('/', ctrl.listHandler);
router.get('/:id', ctrl.getHandler);
router.post('/', requireRole('admin', 'manager'), ctrl.createHandler);
router.put('/:id', requireRole('admin', 'manager'), ctrl.updateHandler);
router.delete('/:id', requireRole('admin'), ctrl.removeHandler);
router.post('/:id/purchase', requireRole('admin', 'manager'), ctrl.purchaseHandler);
router.post('/:id/sell', ctrl.sellHandler); // operators sell during Daily Entry

module.exports = router;
