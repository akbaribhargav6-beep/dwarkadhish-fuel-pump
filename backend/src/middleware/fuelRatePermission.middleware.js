const { ApiError } = require('../utils/apiResponse');
const settingsService = require('../modules/settings/settings.service');
const db = require('../config/db');

/**
 * Fuel rate changes are admin-only by default.
 * - Manager: admin can additionally grant this to ALL managers via
 *   company_settings.allow_manager_rate_change (Admin → Settings).
 * - Operator: admin/manager can grant this per individual operator via
 *   users.can_change_fuel_rate (Operator Management → Assign).
 */
async function requireFuelRateChangePermission(req, res, next) {
  try {
    if (req.user.role === 'admin') return next();

    if (req.user.role === 'manager') {
      const settings = await settingsService.get();
      if (settings?.allow_manager_rate_change) return next();
    }

    if (req.user.role === 'operator') {
      const { rows } = await db.query('SELECT can_change_fuel_rate FROM users WHERE id = $1', [req.user.id]);
      if (rows[0]?.can_change_fuel_rate) return next();
    }

    throw new ApiError(403, 'You do not have permission to change fuel rates. Ask an admin/manager to enable this.');
  } catch (err) {
    next(err);
  }
}

module.exports = { requireFuelRateChangePermission };
