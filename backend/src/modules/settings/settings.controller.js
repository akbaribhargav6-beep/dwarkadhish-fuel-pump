const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const svc = require('./settings.service');

const getHandler = asyncHandler(async (req, res) => ok(res, await svc.get()));

const updateHandler = asyncHandler(async (req, res) => {
  const settings = await svc.update(req.body);
  await writeLog(req, { action: 'settings_update', module: 'settings', description: 'Updated company settings' });
  return ok(res, settings);
});

const uploadLogoHandler = asyncHandler(async (req, res) => {
  const settings = await svc.update({ logoUrl: `/uploads/logo/${req.file.filename}` });
  await writeLog(req, { action: 'settings_update', module: 'settings', description: 'Updated company logo' });
  return ok(res, settings);
});

module.exports = { getHandler, updateHandler, uploadLogoHandler };
