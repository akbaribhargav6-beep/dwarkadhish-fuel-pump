const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const ctrl = require('./notifications.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.listHandler);
router.post('/:id/read', ctrl.markReadHandler);
router.post('/read-all', ctrl.markAllReadHandler);

module.exports = router;
