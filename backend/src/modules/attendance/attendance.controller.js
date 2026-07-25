const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const svc = require('./attendance.service');

const listHandler = asyncHandler(async (req, res) => {
  const employeeId = req.user.role === 'operator' ? req.user.id : req.query.employeeId;
  const rows = await svc.list({ employeeId, from: req.query.from, to: req.query.to });
  return ok(res, rows);
});

const summaryHandler = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const from = req.query.from || today.slice(0, 8) + '01';
  const to = req.query.to || today;
  return ok(res, await svc.summary({ from, to }));
});

module.exports = { listHandler, summaryHandler };
