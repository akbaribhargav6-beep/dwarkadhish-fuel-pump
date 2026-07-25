const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./expenses.service');

const formatDate = (d) => new Date(d).toISOString().slice(0, 10);

const listHandler = asyncHandler(async (req, res) => {
  const rows = await svc.list({ from: req.query.from, to: req.query.to, operatorId: req.query.operatorId, dailyEntryId: req.query.dailyEntryId });
  return ok(res, rows);
});

const updateHandler = asyncHandler(async (req, res) => {
  const before = await svc.getById(req.params.id);
  const updated = await svc.update(req.params.id, req.body);
  await writeLog(req, {
    action: 'update', module: 'expenses',
    description: `Updated expense for ${before.operator_name} on ${formatDate(before.entry_date)}: amount Rs.${before.amount} -> Rs.${updated.amount}, "${before.description}" -> "${updated.description}"`,
  });
  return ok(res, updated);
});

const removeHandler = asyncHandler(async (req, res) => {
  const removed = await svc.remove(req.params.id);
  await writeLog(req, {
    action: 'delete', module: 'expenses',
    description: `Deleted expense for ${removed.operator_name} on ${formatDate(removed.entry_date)}: Rs.${removed.amount} — "${removed.description}"`,
  });
  return ok(res, { id: req.params.id });
});

module.exports = { listHandler, updateHandler, removeHandler };
