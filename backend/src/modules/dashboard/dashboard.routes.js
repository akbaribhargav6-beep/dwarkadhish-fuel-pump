const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const ctrl = require('./dashboard.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.getHandler);

module.exports = router;
