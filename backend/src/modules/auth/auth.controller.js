const asyncHandler = require('../../utils/asyncHandler');
const { ok } = require('../../utils/apiResponse');
const { ApiError } = require('../../utils/apiResponse');
const { writeLog } = require('../../middleware/auditLog');
const authService = require('./auth.service');

const loginHandler = asyncHandler(async (req, res) => {
  const { loginId, password } = req.body;
  if (!loginId || !password) throw new ApiError(400, 'loginId and password are required');

  const result = await authService.login(loginId, password);
  req.user = { id: result.user.id }; // for audit log below
  await writeLog(req, { action: 'login', module: 'auth', description: `${result.user.loginId} logged in` });

  return ok(res, result);
});

const logoutHandler = asyncHandler(async (req, res) => {
  const attendance = await authService.logout(req.user.id);
  await writeLog(req, { action: 'logout', module: 'auth', description: `${req.user.loginId} logged out` });
  return ok(res, { attendance });
});

const meHandler = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  return ok(res, user);
});

module.exports = { loginHandler, logoutHandler, meHandler };
