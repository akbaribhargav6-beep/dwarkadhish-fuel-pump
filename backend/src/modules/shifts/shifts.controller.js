const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./shifts.service');

const listHandler = asyncHandler(async (req, res) => ok(res, await svc.list()));
const getHandler = asyncHandler(async (req, res) => ok(res, await svc.getById(req.params.id)));

const createHandler = asyncHandler(async (req, res) => {
  const shift = await svc.create(req.body);
  await writeLog(req, { action: 'create', module: 'shifts', description: `Created shift ${shift.name}` });
  return created(res, shift);
});

const updateHandler = asyncHandler(async (req, res) => {
  const shift = await svc.update(req.params.id, req.body);
  await writeLog(req, { action: 'update', module: 'shifts', description: `Updated shift ${shift.name}` });
  return ok(res, shift);
});

const removeHandler = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  await writeLog(req, { action: 'delete', module: 'shifts', description: `Deleted shift ${req.params.id}` });
  return ok(res, { id: req.params.id });
});

module.exports = { listHandler, getHandler, createHandler, updateHandler, removeHandler };
