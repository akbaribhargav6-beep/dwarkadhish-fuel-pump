const { ApiError } = require('../utils/apiResponse');

/**
 * Usage: router.delete('/:id', authenticate, requireRole('admin'), handler)
 * Roles: 'admin' | 'manager' | 'operator'
 */
function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) return next(new ApiError(401, 'Not authenticated'));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, `Requires one of roles: ${allowedRoles.join(', ')}`));
    }
    next();
  };
}

module.exports = { requireRole };
