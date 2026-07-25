const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const svc = require('./notifications.service');

const listHandler = asyncHandler(async (req, res) => {
  const rows = await svc.listForUser(req.user.id, req.user.role, { unreadOnly: req.query.unreadOnly });
  return ok(res, rows);
});

const markReadHandler = asyncHandler(async (req, res) => {
  await svc.markRead(req.params.id, req.user.id);
  return ok(res, { id: req.params.id });
});

const markAllReadHandler = asyncHandler(async (req, res) => {
  await svc.markAllRead(req.user.id, req.user.role);
  return ok(res, { message: 'All marked read' });
});

module.exports = { listHandler, markReadHandler, markAllReadHandler };
