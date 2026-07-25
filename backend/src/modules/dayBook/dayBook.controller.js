const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const svc = require('./dayBook.service');

const getHandler = asyncHandler(async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const [summary, shiftWise, operatorWise, nozzleWise] = await Promise.all([
    svc.daySummary(date), svc.shiftWise(date), svc.operatorWise(date), svc.nozzleWise(date),
  ]);
  return ok(res, { date, summary, shiftWise, operatorWise, nozzleWise });
});

module.exports = { getHandler };
