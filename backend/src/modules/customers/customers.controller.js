const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./customers.service');

const listHandler = asyncHandler(async (req, res) => {
  if (req.user.role === 'operator') {
    return ok(res, await svc.listForOperator(req.query.search));
  }
  return ok(res, await svc.list({ search: req.query.search, status: req.query.status }));
});

const getHandler = asyncHandler(async (req, res) => ok(res, await svc.getById(req.params.id)));

const createHandler = asyncHandler(async (req, res) => {
  const customer = await svc.create(req.body, req.user.id);
  await writeLog(req, { action: 'create', module: 'customers', description: `Created customer ${customer.name} (${customer.customer_code})` });
  return created(res, customer);
});

const updateHandler = asyncHandler(async (req, res) => {
  const customer = await svc.update(req.params.id, req.body);
  await writeLog(req, { action: 'update', module: 'customers', description: `Updated customer ${customer.name}` });
  return ok(res, customer);
});

const removeHandler = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  await writeLog(req, { action: 'delete', module: 'customers', description: `Deleted customer ${req.params.id}` });
  return ok(res, { id: req.params.id });
});

const addTransactionHandler = asyncHandler(async (req, res) => {
  const tx = await svc.addTransaction(req.params.id, req.body, req.user.id);
  await writeLog(req, { action: 'create', module: 'credit', description: `${req.body.type} of ${req.body.amount} for customer ${req.params.id} (receipt ${tx.receipt_no})` });
  return created(res, tx);
});

const ledgerHandler = asyncHandler(async (req, res) => ok(res, await svc.ledger(req.params.id)));
const outstandingReportHandler = asyncHandler(async (req, res) => ok(res, await svc.outstandingReport()));

const pendingCreditTotalHandler = asyncHandler(async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const total = await svc.getPendingCreditTotal(req.user.id, date);
  return ok(res, { total, date });
});

const todaysEntriesHandler = asyncHandler(async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  return ok(res, await svc.getTodaysEntriesForOperator(req.user.id, date));
});

module.exports = {
  listHandler, getHandler, createHandler, updateHandler, removeHandler,
  addTransactionHandler, ledgerHandler, outstandingReportHandler,
  pendingCreditTotalHandler, todaysEntriesHandler,
};
