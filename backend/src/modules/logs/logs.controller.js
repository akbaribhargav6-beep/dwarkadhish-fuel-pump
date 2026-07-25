const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const svc = require('./logs.service');

const listHandler = asyncHandler(async (req, res) => {
  const { rows, total } = await svc.list(req.query);
  return ok(res, rows, { total, page: Number(req.query.page || 1), pageSize: Number(req.query.pageSize || 50) });
});

module.exports = { listHandler };
