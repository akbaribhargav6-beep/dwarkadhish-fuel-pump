const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const ctrl = require('./reports.controller');

const router = express.Router();
router.use(authenticate, requireRole('admin', 'manager'));

router.get('/types', ctrl.typesHandler);
router.get('/consolidated/summary', ctrl.consolidatedSummaryHandler);
router.get('/:type', ctrl.getHandler);

module.exports = router;
