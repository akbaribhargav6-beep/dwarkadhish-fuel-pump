const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');

const SELECT = `
  n.id, n.nozzle_number, n.fuel_type, n.tank_id, t.name AS tank_name,
  n.assigned_operator_id, u.name AS assigned_operator_name, n.status, n.created_at
`;

async function list({ operatorId } = {}) {
  const params = [];
  let where = '';
  if (operatorId) {
    params.push(operatorId);
    where = 'WHERE n.assigned_operator_id = $1';
  }
  const { rows } = await db.query(
    `SELECT ${SELECT} FROM nozzles n
     JOIN tanks t ON t.id = n.tank_id
     LEFT JOIN users u ON u.id = n.assigned_operator_id
     ${where} ORDER BY n.nozzle_number`,
    params
  );
  return rows;
}

async function getById(id) {
  const { rows } = await db.query(
    `SELECT ${SELECT} FROM nozzles n JOIN tanks t ON t.id = n.tank_id LEFT JOIN users u ON u.id = n.assigned_operator_id WHERE n.id = $1`,
    [id]
  );
  if (!rows[0]) throw new ApiError(404, 'Nozzle not found');
  return rows[0];
}

async function create({ nozzleNumber, fuelType, tankId, assignedOperatorId }) {
  const existing = await db.query('SELECT id FROM nozzles WHERE nozzle_number = $1', [nozzleNumber]);
  if (existing.rows[0]) throw new ApiError(409, 'Nozzle number already exists');
  const { rows } = await db.query(
    `INSERT INTO nozzles (nozzle_number, fuel_type, tank_id, assigned_operator_id) VALUES ($1,$2,$3,$4) RETURNING id`,
    [nozzleNumber, fuelType, tankId, assignedOperatorId || null]
  );
  return getById(rows[0].id);
}

async function update(id, { nozzleNumber, fuelType, tankId, assignedOperatorId, status }) {
  const before = await getById(id);
  await db.query(
    `UPDATE nozzles SET nozzle_number = COALESCE($1,nozzle_number), fuel_type = COALESCE($2,fuel_type),
     tank_id = COALESCE($3,tank_id), assigned_operator_id = $4, status = COALESCE($5,status) WHERE id = $6`,
    [nozzleNumber, fuelType, tankId, assignedOperatorId || null, status, id]
  );
  const after = await getById(id);
  return { ...after, previousOperatorName: before.assigned_operator_name };
}

async function remove(id) {
  await getById(id);
  await db.query('DELETE FROM nozzles WHERE id = $1', [id]);
}

module.exports = { list, getById, create, update, remove };
