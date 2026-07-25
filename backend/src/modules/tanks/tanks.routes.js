const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const { requireFuelRateChangePermission } = require('../../middleware/fuelRatePermission.middleware');
const ctrl = require('./tanks.controller');

const router = express.Router();
router.use(authenticate);

router.get('/rates/current', ctrl.currentRatesHandler);
router.get('/rates/history', ctrl.rateHistoryHandler);
router.post('/rates', requireFuelRateChangePermission, ctrl.setRateHandler);

router.get('/', ctrl.listHandler);
router.get('/:id', ctrl.getHandler);
router.post('/', requireRole('admin'), ctrl.createHandler);
router.put('/:id', requireRole('admin'), ctrl.updateHandler);
router.delete('/:id', requireRole('admin'), ctrl.removeHandler);
router.get('/:id/purchases', ctrl.listPurchasesHandler);
router.post('/:id/purchases', requireRole('admin'), ctrl.addPurchaseHandler);

module.exports = router;
