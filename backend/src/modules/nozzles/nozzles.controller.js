const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./nozzles.service');

const listHandler = asyncHandler(async (req, res) => {
  // Operators only ever see their own assigned nozzles.
  const operatorId = req.user.role === 'operator' ? req.user.id : req.query.operatorId;
  return ok(res, await svc.list({ operatorId }));
});

const getHandler = asyncHandler(async (req, res) => {
  const nozzle = await svc.getById(req.params.id);
  if (req.user.role === 'operator' && nozzle.assigned_operator_id !== req.user.id) {
    return res.status(403).json({ success: false, error: { message: 'Not your assigned nozzle' } });
  }
  return ok(res, nozzle);
});

const createHandler = asyncHandler(async (req, res) => {
  const nozzle = await svc.create(req.body);
  await writeLog(req, { action: 'create', module: 'nozzles', description: `Created nozzle ${nozzle.nozzle_number}` });
  return created(res, nozzle);
});

const updateHandler = asyncHandler(async (req, res) => {
  const nozzle = await svc.update(req.params.id, req.body);
  const description = nozzle.previousOperatorName !== nozzle.assigned_operator_name
    ? `Reassigned nozzle ${nozzle.nozzle_number}: ${nozzle.previousOperatorName || 'unassigned'} -> ${nozzle.assigned_operator_name || 'unassigned'}`
    : `Updated nozzle ${nozzle.nozzle_number}`;
  await writeLog(req, { action: 'update', module: 'nozzles', description });
  return ok(res, nozzle);
});

const removeHandler = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  await writeLog(req, { action: 'delete', module: 'nozzles', description: `Deleted nozzle ${req.params.id}` });
  return ok(res, { id: req.params.id });
});

module.exports = { listHandler, getHandler, createHandler, updateHandler, removeHandler };
