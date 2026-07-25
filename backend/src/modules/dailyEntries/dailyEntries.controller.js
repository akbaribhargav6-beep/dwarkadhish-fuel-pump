const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./dailyEntries.service');

const listHandler = asyncHandler(async (req, res) => {
  const rows = await svc.list({
    actorRole: req.user.role, actorId: req.user.id,
    date: req.query.date, from: req.query.from, to: req.query.to,
    shiftId: req.query.shiftId, operatorId: req.query.operatorId,
    nozzleId: req.query.nozzleId, status: req.query.status,
  });
  return ok(res, rows);
});

const getHandler = asyncHandler(async (req, res) => ok(res, await svc.getById(req.params.id)));

const openingMeterHandler = asyncHandler(async (req, res) => {
  const openingMeter = await svc.getOpeningMeter(req.query.nozzleId);
  const fuelRate = req.query.fuelType ? await svc.getCurrentRate(req.query.fuelType) : null;
  return ok(res, { openingMeter, fuelRate });
});

const createHandler = asyncHandler(async (req, res) => {
  const entry = await svc.create(req.body, req.user.id);
  await writeLog(req, { action: 'create', module: 'daily_entries', description: `Submitted daily entry for nozzle ${req.body.nozzleId} (pending approval)` });
  return created(res, entry);
});

const updateHandler = asyncHandler(async (req, res) => {
  const entry = await svc.update(req.params.id, req.body, req.user.id);
  await writeLog(req, { action: 'update', module: 'daily_entries', description: `Resubmitted daily entry ${req.params.id}` });
  return ok(res, entry);
});

const approveHandler = asyncHandler(async (req, res) => {
  const entry = await svc.approve(req.params.id, req.user.id);
  await writeLog(req, { action: 'approve', module: 'daily_entries', description: `Approved daily entry ${req.params.id}` });
  return ok(res, entry);
});

const rejectHandler = asyncHandler(async (req, res) => {
  const entry = await svc.reject(req.params.id, req.body.reason, req.user.id);
  await writeLog(req, { action: 'reject', module: 'daily_entries', description: `Rejected daily entry ${req.params.id}: ${req.body.reason}` });
  return ok(res, entry);
});

module.exports = { listHandler, getHandler, openingMeterHandler, createHandler, updateHandler, approveHandler, rejectHandler };
