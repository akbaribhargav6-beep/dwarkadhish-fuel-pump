const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');

async function list() {
  const { rows } = await db.query(`SELECT * FROM shifts ORDER BY sequence`);
  const now = new Date();
  const nowTime = now.toTimeString().slice(0, 8);
  return rows.map((s) => ({ ...s, computedStatus: computeStatus(s, nowTime) }));
}

function computeStatus(shift, nowTime) {
  const { start_time, end_time } = shift;
  const overnight = end_time < start_time; // e.g. 22:00 -> 06:00
  const isCurrent = overnight
    ? (nowTime >= start_time || nowTime < end_time)
    : (nowTime >= start_time && nowTime < end_time);
  if (isCurrent) return 'current';
  return nowTime < start_time ? 'upcoming' : 'completed';
}

async function getById(id) {
  const { rows } = await db.query('SELECT * FROM shifts WHERE id = $1', [id]);
  if (!rows[0]) throw new ApiError(404, 'Shift not found');
  return rows[0];
}

async function create({ name, startTime, endTime, sequence }) {
  const { rows } = await db.query(
    `INSERT INTO shifts (name, start_time, end_time, sequence) VALUES ($1,$2,$3,$4) RETURNING *`,
    [name, startTime, endTime, sequence || 1]
  );
  return rows[0];
}

async function update(id, { name, startTime, endTime, sequence, isActive }) {
  await getById(id);
  const { rows } = await db.query(
    `UPDATE shifts SET name = COALESCE($1,name), start_time = COALESCE($2,start_time),
     end_time = COALESCE($3,end_time), sequence = COALESCE($4,sequence), is_active = COALESCE($5,is_active)
     WHERE id = $6 RETURNING *`,
    [name, startTime, endTime, sequence, isActive, id]
  );
  return rows[0];
}

async function remove(id) {
  await getById(id);
  await db.query('DELETE FROM shifts WHERE id = $1', [id]);
}

module.exports = { list, getById, create, update, remove };
