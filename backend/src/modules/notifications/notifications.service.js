const db = require('../../config/db');

async function create({ userId, role, type, title, message }) {
  const { rows } = await db.query(
    `INSERT INTO notifications (user_id, role, type, title, message) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [userId || null, role || null, type, title, message || null]
  );
  return rows[0];
}

async function listForUser(userId, role, { unreadOnly } = {}) {
  const conditions = [`(user_id = $1 OR (user_id IS NULL AND role = $2))`];
  const params = [userId, role];
  if (unreadOnly === 'true' || unreadOnly === true) conditions.push('is_read = false');
  const { rows } = await db.query(
    `SELECT * FROM notifications WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC LIMIT 100`,
    params
  );
  return rows;
}

async function markRead(id, userId) {
  await db.query(`UPDATE notifications SET is_read = true WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)`, [id, userId]);
}

async function markAllRead(userId, role) {
  await db.query(
    `UPDATE notifications SET is_read = true WHERE (user_id = $1 OR (user_id IS NULL AND role = $2)) AND is_read = false`,
    [userId, role]
  );
}

module.exports = { create, listForUser, markRead, markAllRead };
