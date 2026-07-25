const db = require('../../config/db');
const { hashPassword } = require('../../utils/password');
const { ApiError } = require('../../utils/apiResponse');
const notificationsService = require('../notifications/notifications.service');

const SELECT_FIELDS = `
  u.id, u.login_id, u.role, u.name, u.phone, u.email, u.photo_url, u.status, u.created_at,
  u.default_shift_id, s.name AS default_shift_name, u.can_change_fuel_rate,
  ed.address, ed.date_of_joining, ed.monthly_salary, ed.documents,
  COALESCE(
    (SELECT json_agg(json_build_object('id', n.id, 'nozzle_number', n.nozzle_number, 'fuel_type', n.fuel_type) ORDER BY n.nozzle_number)
     FROM nozzles n WHERE n.assigned_operator_id = u.id),
    '[]'
  ) AS assigned_nozzles
`;

// Managers may only see/manage operators. Admins see everyone.
function enforceScopeForActor(actorRole, targetRole) {
  if (actorRole === 'manager' && targetRole && targetRole !== 'operator') {
    throw new ApiError(403, 'Managers can only manage Operator accounts');
  }
}

async function list({ actorRole, role, status, search }) {
  const conditions = [];
  const params = [];

  if (actorRole === 'manager') {
    conditions.push(`u.role = 'operator'`);
  } else if (role) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }

  if (status) {
    params.push(status);
    conditions.push(`u.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(u.name ILIKE $${params.length} OR u.login_id ILIKE $${params.length} OR u.phone ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(
    `SELECT ${SELECT_FIELDS}
     FROM users u
     LEFT JOIN employee_details ed ON ed.user_id = u.id
     LEFT JOIN shifts s ON s.id = u.default_shift_id
     ${where}
     ORDER BY u.created_at DESC`,
    params
  );
  return rows;
}

async function getById(id) {
  const { rows } = await db.query(
    `SELECT ${SELECT_FIELDS} FROM users u
     LEFT JOIN employee_details ed ON ed.user_id = u.id
     LEFT JOIN shifts s ON s.id = u.default_shift_id
     WHERE u.id = $1`,
    [id]
  );
  if (!rows[0]) throw new ApiError(404, 'User not found');
  return rows[0];
}

async function create({ actorRole, actorId, loginId, password, role, name, phone, email, address, dateOfJoining, monthlySalary }) {
  enforceScopeForActor(actorRole, role);

  const existing = await db.query('SELECT id FROM users WHERE login_id = $1', [loginId]);
  if (existing.rows[0]) throw new ApiError(409, 'Login ID already exists');

  return db.withTransaction(async (client) => {
    const passwordHash = await hashPassword(password);
    const userRes = await client.query(
      `INSERT INTO users (login_id, password_hash, role, name, phone, email, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, login_id, role, name, phone, email, status, created_at`,
      [loginId, passwordHash, role, name, phone || null, email || null, actorId]
    );
    const user = userRes.rows[0];

    if (role !== 'admin') {
      await client.query(
        `INSERT INTO employee_details (user_id, address, date_of_joining, monthly_salary)
         VALUES ($1,$2,$3,$4)`,
        [user.id, address || null, dateOfJoining || null, monthlySalary || 0]
      );
    }
    return user;
  });
}

async function update(id, { actorRole, name, phone, email, address, dateOfJoining, monthlySalary, status }) {
  const target = await getById(id);
  enforceScopeForActor(actorRole, target.role);

  await db.query(
    `UPDATE users SET name = COALESCE($1,name), phone = COALESCE($2,phone), email = COALESCE($3,email),
     status = COALESCE($4,status) WHERE id = $5`,
    [name, phone, email, status, id]
  );

  if (target.role !== 'admin') {
    await db.query(
      `INSERT INTO employee_details (user_id, address, date_of_joining, monthly_salary)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (user_id) DO UPDATE SET
         address = COALESCE($2, employee_details.address),
         date_of_joining = COALESCE($3, employee_details.date_of_joining),
         monthly_salary = COALESCE($4, employee_details.monthly_salary)`,
      [id, address, dateOfJoining, monthlySalary]
    );
  }
  return getById(id);
}

/**
 * One-time standing assignment (Operator Management): default shift + assigned nozzles +
 * fuel-rate-change permission. Set once by Admin/Manager; the operator sees the same
 * nozzles/shift automatically every day afterwards — no daily re-assignment.
 */
async function updateAssignment(id, { shiftId, nozzleIds, canChangeFuelRate }, actorRole) {
  const target = await getById(id);
  if (target.role !== 'operator') throw new ApiError(400, 'Only operators have a nozzle/shift assignment');
  enforceScopeForActor(actorRole, target.role);

  const newNozzleIds = Array.isArray(nozzleIds) ? nozzleIds : [];
  const oldNozzleNumbers = target.assigned_nozzles.map((n) => n.nozzle_number).sort().join(', ') || 'none';

  await db.withTransaction(async (client) => {
    await client.query(
      `UPDATE users SET default_shift_id = $1, can_change_fuel_rate = $2 WHERE id = $3`,
      [shiftId || null, !!canChangeFuelRate, id]
    );
    // Reconcile nozzle assignment: unassign whatever this operator no longer holds, assign the new set.
    await client.query(
      `UPDATE nozzles SET assigned_operator_id = NULL WHERE assigned_operator_id = $1 AND NOT (id = ANY($2::uuid[]))`,
      [id, newNozzleIds]
    );
    if (newNozzleIds.length) {
      await client.query(
        `UPDATE nozzles SET assigned_operator_id = $1 WHERE id = ANY($2::uuid[])`,
        [id, newNozzleIds]
      );
    }
  });

  const updated = await getById(id);
  const newNozzleNumbers = updated.assigned_nozzles.map((n) => n.nozzle_number).sort().join(', ') || 'none';

  const changes = [];
  if ((target.default_shift_name || 'none') !== (updated.default_shift_name || 'none')) {
    changes.push(`shift: ${target.default_shift_name || 'none'} -> ${updated.default_shift_name || 'none'}`);
  }
  if (oldNozzleNumbers !== newNozzleNumbers) {
    changes.push(`nozzles: [${oldNozzleNumbers}] -> [${newNozzleNumbers}]`);
  }
  if (target.can_change_fuel_rate !== updated.can_change_fuel_rate) {
    changes.push(`fuel rate permission: ${target.can_change_fuel_rate} -> ${updated.can_change_fuel_rate}`);
  }

  if (changes.length) {
    await notificationsService.create({
      userId: id, type: 'general', title: 'Your assignment was updated',
      message: changes.join('; '),
    });
  }

  return { ...updated, auditDescription: changes.length ? `Updated assignment for ${target.name} (${target.login_id}) — ${changes.join('; ')}` : null };
}

async function remove(id, actorRole) {
  const target = await getById(id);
  enforceScopeForActor(actorRole, target.role);
  await db.query('DELETE FROM users WHERE id = $1', [id]);
}

async function resetPassword(id, newPassword, actorRole) {
  const target = await getById(id);
  enforceScopeForActor(actorRole, target.role);
  const hash = await hashPassword(newPassword);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, id]);
}

async function setPhoto(id, photoUrl) {
  await db.query('UPDATE users SET photo_url = $1 WHERE id = $2', [photoUrl, id]);
  return getById(id);
}

async function addDocument(id, doc) {
  await db.query(
    `UPDATE employee_details SET documents = documents || $1::jsonb WHERE user_id = $2`,
    [JSON.stringify([doc]), id]
  );
  return getById(id);
}

// --- Salaries ---
async function listSalaries(employeeId) {
  const { rows } = await db.query(
    `SELECT * FROM salaries WHERE employee_id = $1 ORDER BY year DESC, month DESC`,
    [employeeId]
  );
  return rows;
}

async function upsertSalary(employeeId, { month, year, basic, allowances, deductions, paid, paidOn }) {
  const { rows } = await db.query(
    `INSERT INTO salaries (employee_id, month, year, basic, allowances, deductions, paid, paid_on)
     VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7,false),$8)
     ON CONFLICT (employee_id, month, year) DO UPDATE SET
       basic = EXCLUDED.basic, allowances = EXCLUDED.allowances, deductions = EXCLUDED.deductions,
       paid = EXCLUDED.paid, paid_on = EXCLUDED.paid_on
     RETURNING *`,
    [employeeId, month, year, basic || 0, allowances || 0, deductions || 0, paid, paidOn || null]
  );
  return rows[0];
}

module.exports = { list, getById, create, update, updateAssignment, remove, resetPassword, setPhoto, addDocument, listSalaries, upsertSalary };
