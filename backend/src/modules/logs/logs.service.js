const db = require('../../config/db');

async function list({ userId, module, action, from, to, page = 1, pageSize = 50 }) {
  const conditions = [];
  const params = [];
  if (userId) { params.push(userId); conditions.push(`sl.user_id = $${params.length}`); }
  if (module) { params.push(module); conditions.push(`sl.module = $${params.length}`); }
  if (action) { params.push(action); conditions.push(`sl.action = $${params.length}`); }
  if (from) { params.push(from); conditions.push(`sl.created_at >= $${params.length}`); }
  if (to) { params.push(to); conditions.push(`sl.created_at <= $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const offset = (Number(page) - 1) * Number(pageSize);
  params.push(Number(pageSize), offset);

  const { rows } = await db.query(
    `SELECT sl.*, u.name AS user_name, u.login_id FROM system_logs sl LEFT JOIN users u ON u.id = sl.user_id
     ${where} ORDER BY sl.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const countRes = await db.query(`SELECT COUNT(*) FROM system_logs sl ${where}`, params.slice(0, -2));
  return { rows, total: Number(countRes.rows[0].count) };
}

module.exports = { list };
