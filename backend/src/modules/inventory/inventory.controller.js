const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./inventory.service');

const listHandler = asyncHandler(async (req, res) => ok(res, await svc.list({ category: req.query.category, lowStockOnly: req.query.lowStockOnly })));
const getHandler = asyncHandler(async (req, res) => ok(res, await svc.getById(req.params.id)));

const createHandler = asyncHandler(async (req, res) => {
  const item = await svc.create(req.body);
  await writeLog(req, { action: 'create', module: 'inventory', description: `Created inventory item ${item.name}` });
  return created(res, item);
});

const updateHandler = asyncHandler(async (req, res) => {
  const item = await svc.update(req.params.id, req.body);
  await writeLog(req, { action: 'update', module: 'inventory', description: `Updated inventory item ${item.name}` });
  return ok(res, item);
});

const removeHandler = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  await writeLog(req, { action: 'delete', module: 'inventory', description: `Deleted inventory item ${req.params.id}` });
  return ok(res, { id: req.params.id });
});

const purchaseHandler = asyncHandler(async (req, res) => {
  const tx = await svc.purchase(req.params.id, req.body, req.user.id);
  await writeLog(req, { action: 'create', module: 'inventory', description: `Purchased ${req.body.quantity} of item ${req.params.id}` });
  return created(res, tx);
});

const sellHandler = asyncHandler(async (req, res) => {
  const tx = await svc.sell(req.params.id, req.body, req.user.id);
  await writeLog(req, { action: 'create', module: 'inventory', description: `Sold ${req.body.quantity} of item ${req.params.id}` });
  return created(res, tx);
});

const transactionsHandler = asyncHandler(async (req, res) => ok(res, await svc.transactions(req.query)));

module.exports = { listHandler, getHandler, createHandler, updateHandler, removeHandler, purchaseHandler, sellHandler, transactionsHandler };
