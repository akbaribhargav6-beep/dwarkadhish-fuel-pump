const db = require('../../config/db');
const { comparePassword } = require('../../utils/password');
const { signToken } = require('../../utils/jwt');
const { ApiError } = require('../../utils/apiResponse');

async function login(loginId, password) {
  const { rows } = await db.query(
    `SELECT id, login_id, password_hash, role, name, status, default_shift_id, can_change_fuel_rate FROM users WHERE login_id = $1`,
    [loginId]
  );
  const user = rows[0];
  if (!user) throw new ApiError(401, 'Invalid login ID or password');
  if (user.status !== 'active') throw new ApiError(403, 'Account is inactive. Contact admin.');

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) throw new ApiError(401, 'Invalid login ID or password');

  const token = signToken({ sub: user.id, role: user.role });

  let attendance = null;
  if (user.role === 'operator') {
    attendance = await markAttendanceLogin(user.id, user.default_shift_id);
  }

  return {
    token,
    user: {
      id: user.id, loginId: user.login_id, role: user.role, name: user.name,
      defaultShiftId: user.default_shift_id, canChangeFuelRate: user.can_change_fuel_rate,
    },
    attendance,
  };
}

async function markAttendanceLogin(employeeId, defaultShiftId) {
  const today = new Date().toISOString().slice(0, 10);
  const shiftId = defaultShiftId || null;

  const existing = await db.query(
    `SELECT id, login_time FROM attendance WHERE employee_id = $1 AND date = $2 AND shift_id IS NOT DISTINCT FROM $3`,
    [employeeId, today, shiftId]
  );

  if (existing.rows[0]) {
    return existing.rows[0];
  }

  const { rows } = await db.query(
    `INSERT INTO attendance (employee_id, shift_id, date, login_time)
     VALUES ($1, $2, $3, now())
     RETURNING id, shift_id, date, login_time`,
    [employeeId, shiftId, today]
  );
  return rows[0];
}

async function logout(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const { rows } = await db.query(
    `UPDATE attendance
     SET logout_time = now(),
         working_hours = ROUND(EXTRACT(EPOCH FROM (now() - login_time)) / 3600.0, 2)
     WHERE employee_id = $1 AND date = $2 AND logout_time IS NULL
     RETURNING id, logout_time, working_hours`,
    [userId, today]
  );
  return rows[0] || null;
}

async function getMe(userId) {
  const { rows } = await db.query(
    `SELECT id, login_id, role, name, phone, email, photo_url, default_shift_id, can_change_fuel_rate FROM users WHERE id = $1`,
    [userId]
  );
  if (!rows[0]) throw new ApiError(404, 'User not found');
  return rows[0];
}

module.exports = { login, logout, getMe, markAttendanceLogin };
