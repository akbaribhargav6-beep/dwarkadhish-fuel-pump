const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./users.service');

const listHandler = asyncHandler(async (req, res) => {
  const rows = await svc.list({ actorRole: req.user.role, role: req.query.role, status: req.query.status, search: req.query.search });
  return ok(res, rows);
});

const getHandler = asyncHandler(async (req, res) => {
  const row = await svc.getById(req.params.id);
  return ok(res, row);
});

const createHandler = asyncHandler(async (req, res) => {
  const user = await svc.create({ actorRole: req.user.role, actorId: req.user.id, ...req.body });
  await writeLog(req, { action: 'create', module: 'users', description: `Created ${user.role} ${user.login_id}` });
  return created(res, user);
});

const updateHandler = asyncHandler(async (req, res) => {
  const user = await svc.update(req.params.id, { actorRole: req.user.role, ...req.body });
  await writeLog(req, { action: 'update', module: 'users', description: `Updated user ${user.login_id}` });
  return ok(res, user);
});

const updateAssignmentHandler = asyncHandler(async (req, res) => {
  const { auditDescription, ...user } = await svc.updateAssignment(req.params.id, req.body, req.user.role);
  if (auditDescription) {
    await writeLog(req, { action: 'update', module: 'operator_assignment', description: auditDescription });
  }
  return ok(res, user);
});

const removeHandler = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id, req.user.role);
  await writeLog(req, { action: 'delete', module: 'users', description: `Deleted user ${req.params.id}` });
  return ok(res, { id: req.params.id });
});

const resetPasswordHandler = asyncHandler(async (req, res) => {
  await svc.resetPassword(req.params.id, req.body.password, req.user.role);
  await writeLog(req, { action: 'update', module: 'users', description: `Reset password for user ${req.params.id}` });
  return ok(res, { message: 'Password updated' });
});

const uploadPhotoHandler = asyncHandler(async (req, res) => {
  const url = `/uploads/photos/${req.file.filename}`;
  const user = await svc.setPhoto(req.params.id, url);
  return ok(res, user);
});

const uploadDocumentHandler = asyncHandler(async (req, res) => {
  const doc = { name: req.body.name || req.file.originalname, url: `/uploads/documents/${req.file.filename}` };
  const user = await svc.addDocument(req.params.id, doc);
  return ok(res, user);
});

const listSalariesHandler = asyncHandler(async (req, res) => {
  const rows = await svc.listSalaries(req.params.id);
  return ok(res, rows);
});

const upsertSalaryHandler = asyncHandler(async (req, res) => {
  const row = await svc.upsertSalary(req.params.id, req.body);
  await writeLog(req, { action: 'update', module: 'salaries', description: `Salary set for employee ${req.params.id} (${req.body.month}/${req.body.year})` });
  return ok(res, row);
});

module.exports = {
  listHandler, getHandler, createHandler, updateHandler, updateAssignmentHandler, removeHandler, resetPasswordHandler,
  uploadPhotoHandler, uploadDocumentHandler, listSalariesHandler, upsertSalaryHandler,
};
