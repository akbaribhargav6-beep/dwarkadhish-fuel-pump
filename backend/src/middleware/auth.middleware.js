const { verifyToken } = require('../utils/jwt');
const { ApiError } = require('../utils/apiResponse');
const db = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new ApiError(401, 'Missing or invalid Authorization header');
    }
    const payload = verifyToken(token);

    const { rows } = await db.query(
      'SELECT id, login_id, role, name, status FROM users WHERE id = $1',
      [payload.sub]
    );
    const user = rows[0];
    if (!user || user.status !== 'active') {
      throw new ApiError(401, 'User not found or inactive');
    }
    req.user = { id: user.id, loginId: user.login_id, role: user.role, name: user.name };
    next();
  } catch (err) {
    if (err instanceof ApiError) return next(err);
    return next(new ApiError(401, 'Invalid or expired token'));
  }
}

module.exports = { authenticate };
