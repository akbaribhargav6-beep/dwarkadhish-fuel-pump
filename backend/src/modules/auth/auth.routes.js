const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const ctrl = require('./auth.controller');

const router = express.Router();

router.post('/login', ctrl.loginHandler);
router.post('/logout', authenticate, ctrl.logoutHandler);
router.get('/me', authenticate, ctrl.meHandler);

module.exports = router;
