const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./customers.controller');

const router = express.Router();
router.use(authenticate);

router.get('/outstanding-report', requireRole('admin', 'manager'), ctrl.outstandingReportHandler);
router.get('/credit/pending-total', ctrl.pendingCreditTotalHandler);
router.get('/credit/today', ctrl.todaysEntriesHandler);
router.get('/', ctrl.listHandler);
router.get('/:id', ctrl.getHandler);
router.post('/', requireRole('admin', 'manager'), ctrl.createHandler);
router.put('/:id', requireRole('admin', 'manager'), ctrl.updateHandler);
router.delete('/:id', requireRole('admin'), ctrl.removeHandler);
router.get('/:id/ledger', ctrl.ledgerHandler);
router.post('/:id/transactions', ctrl.addTransactionHandler); // operators use this for Quick Credit Entry

module.exports = router;
