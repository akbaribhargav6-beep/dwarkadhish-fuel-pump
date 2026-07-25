const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./reports.service');

const typesHandler = asyncHandler(async (req, res) => ok(res, svc.REPORT_TYPES));

const consolidatedSummaryHandler = asyncHandler(async (req, res) => {
  const summary = await svc.consolidatedSummary(req.query);
  await writeLog(req, { action: 'export', module: 'reports', description: '24-Hour Consolidated Report viewed' });
  return ok(res, summary);
});

const getHandler = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const rows = await svc.getReport(type, req.query);
  await writeLog(req, { action: 'export', module: 'reports', description: `Viewed/exported "${type}" report` });
  return ok(res, rows);
});

module.exports = { typesHandler, getHandler, consolidatedSummaryHandler };
