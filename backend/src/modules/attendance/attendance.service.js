const db = require('../../config/db');

async function list({ employeeId, from, to }) {
  const conditions = [];
  const params = [];
  if (employeeId) { params.push(employeeId); conditions.push(`a.employee_id = $${params.length}`); }
  if (from) { params.push(from); conditions.push(`a.date >= $${params.length}`); }
  if (to) { params.push(to); conditions.push(`a.date <= $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(
    `SELECT a.*, u.name AS employee_name, s.name AS shift_name
     FROM attendance a
     JOIN users u ON u.id = a.employee_id
     LEFT JOIN shifts s ON s.id = a.shift_id
     ${where} ORDER BY a.date DESC, a.login_time DESC`,
    params
  );
  return rows;
}

async function summary({ from, to }) {
  const { rows } = await db.query(
    `SELECT u.id AS employee_id, u.name AS employee_name,
            COUNT(a.id) AS days_present,
            COALESCE(SUM(a.working_hours),0) AS total_hours,
            COALESCE(AVG(a.working_hours),0) AS avg_hours
     FROM users u
     LEFT JOIN attendance a ON a.employee_id = u.id AND a.date BETWEEN $1 AND $2
     WHERE u.role IN ('operator','manager')
     GROUP BY u.id, u.name
     ORDER BY u.name`,
    [from, to]
  );
  return rows;
}

module.exports = { list, summary };
