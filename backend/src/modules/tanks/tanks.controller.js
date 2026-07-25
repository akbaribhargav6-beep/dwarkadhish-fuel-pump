const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./tanks.service');

const listHandler = asyncHandler(async (req, res) => ok(res, await svc.list()));
const getHandler = asyncHandler(async (req, res) => ok(res, await svc.getById(req.params.id)));

const createHandler = asyncHandler(async (req, res) => {
  const tank = await svc.create(req.body);
  await writeLog(req, { action: 'create', module: 'tanks', description: `Created tank ${tank.name}` });
  return created(res, tank);
});

const updateHandler = asyncHandler(async (req, res) => {
  const tank = await svc.update(req.params.id, req.body);
  await writeLog(req, { action: 'update', module: 'tanks', description: `Updated tank ${tank.name}` });
  return ok(res, tank);
});

const removeHandler = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  await writeLog(req, { action: 'delete', module: 'tanks', description: `Deleted tank ${req.params.id}` });
  return ok(res, { id: req.params.id });
});

const addPurchaseHandler = asyncHandler(async (req, res) => {
  const purchase = await svc.addPurchase(req.params.id, req.body, req.user.id);
  await writeLog(req, { action: 'create', module: 'tanks', description: `Purchase of ${req.body.quantity}L added to tank ${req.params.id}` });
  return created(res, purchase);
});

const listPurchasesHandler = asyncHandler(async (req, res) => ok(res, await svc.listPurchases(req.params.id)));

const currentRatesHandler = asyncHandler(async (req, res) => ok(res, await svc.getCurrentRates()));
const rateHistoryHandler = asyncHandler(async (req, res) => ok(res, await svc.getRateHistory(req.query.fuelType)));

const setRateHandler = asyncHandler(async (req, res) => {
  const rate = await svc.setRate(req.body, req.user.id);
  const oldRateText = rate.oldRate === null ? 'not set' : `Rs.${rate.oldRate}`;
  await writeLog(req, {
    action: 'update', module: 'tanks',
    description: `Changed ${req.body.fuelType} rate from ${oldRateText} to Rs.${req.body.rate}`,
  });
  return created(res, rate);
});

module.exports = {
  listHandler, getHandler, createHandler, updateHandler, removeHandler,
  addPurchaseHandler, listPurchasesHandler, currentRatesHandler, rateHistoryHandler, setRateHandler,
};
