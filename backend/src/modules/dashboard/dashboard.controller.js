const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const svc = require('./dashboard.service');

const getHandler = asyncHandler(async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  if (req.user.role === 'operator') {
    return ok(res, await svc.operatorDashboard(req.user.id, date));
  }
  return ok(res, await svc.adminDashboard(date));
});

module.exports = { getHandler };
