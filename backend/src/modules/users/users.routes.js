const express = require('express');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireRole } = require('../../middleware/rbac.middleware');
const { uploadPhoto, uploadDocument } = require('../../middleware/upload');
const ctrl = require('./users.controller');

const router = express.Router();
router.use(authenticate);

router.get('/', requireRole('admin', 'manager'), ctrl.listHandler);
router.get('/:id', requireRole('admin', 'manager'), ctrl.getHandler);
router.post('/', requireRole('admin', 'manager'), ctrl.createHandler);
router.put('/:id', requireRole('admin', 'manager'), ctrl.updateHandler);
router.post('/:id/assignment', requireRole('admin', 'manager'), ctrl.updateAssignmentHandler);
router.delete('/:id', requireRole('admin'), ctrl.removeHandler);
router.post('/:id/reset-password', requireRole('admin', 'manager'), ctrl.resetPasswordHandler);
router.post('/:id/photo', requireRole('admin', 'manager'), uploadPhoto.single('photo'), ctrl.uploadPhotoHandler);
router.post('/:id/documents', requireRole('admin', 'manager'), uploadDocument.single('document'), ctrl.uploadDocumentHandler);
router.get('/:id/salaries', requireRole('admin', 'manager'), ctrl.listSalariesHandler);
router.post('/:id/salaries', requireRole('admin', 'manager'), ctrl.upsertSalaryHandler);

module.exports = router;
