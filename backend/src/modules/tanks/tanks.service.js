const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');

async function list() {
  const { rows } = await db.query(`SELECT * FROM tanks ORDER BY name`);
  return rows;
}

async function getById(id) {
  const { rows } = await db.query('SELECT * FROM tanks WHERE id = $1', [id]);
  if (!rows[0]) throw new ApiError(404, 'Tank not found');
  return rows[0];
}

async function create({ name, fuelType, capacity, currentStock, lowStockThreshold }) {
  const { rows } = await db.query(
    `INSERT INTO tanks (name, fuel_type, capacity, current_stock, low_stock_threshold)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [name, fuelType, capacity, currentStock || 0, lowStockThreshold || 1000]
  );
  return rows[0];
}

async function update(id, { name, capacity, lowStockThreshold }) {
  await getById(id);
  const { rows } = await db.query(
    `UPDATE tanks SET name = COALESCE($1,name), capacity = COALESCE($2,capacity),
     low_stock_threshold = COALESCE($3,low_stock_threshold) WHERE id = $4 RETURNING *`,
    [name, capacity, lowStockThreshold, id]
  );
  return rows[0];
}

async function remove(id) {
  await getById(id);
  await db.query('DELETE FROM tanks WHERE id = $1', [id]);
}

async function addPurchase(tankId, { quantity, rate, supplier, invoiceNo, purchaseDate }, actorId) {
  const tank = await getById(tankId);
  return db.withTransaction(async (client) => {
    const purchaseRes = await client.query(
      `INSERT INTO tank_purchases (tank_id, quantity, rate, supplier, invoice_no, purchase_date, created_by)
       VALUES ($1,$2,$3,$4,$5,COALESCE($6, CURRENT_DATE),$7) RETURNING *`,
      [tankId, quantity, rate, supplier || null, invoiceNo || null, purchaseDate || null, actorId]
    );
    const newStock = Number(tank.current_stock) + Number(quantity);
    await client.query('UPDATE tanks SET current_stock = $1 WHERE id = $2', [newStock, tankId]);
    return purchaseRes.rows[0];
  });
}

async function listPurchases(tankId) {
  const { rows } = await db.query(
    `SELECT * FROM tank_purchases WHERE tank_id = $1 ORDER BY purchase_date DESC, created_at DESC`,
    [tankId]
  );
  return rows;
}

// --- Fuel rates ---
async function getCurrentRates() {
  const { rows } = await db.query(`
    SELECT DISTINCT ON (fuel_type) fuel_type, rate, effective_from
    FROM fuel_rates ORDER BY fuel_type, effective_from DESC
  `);
  return rows;
}

async function getRateHistory(fuelType) {
  const params = [];
  let where = '';
  if (fuelType) { params.push(fuelType); where = 'WHERE fuel_type = $1'; }
  const { rows } = await db.query(
    `SELECT fr.*, u.name AS created_by_name FROM fuel_rates fr LEFT JOIN users u ON u.id = fr.created_by
     ${where} ORDER BY effective_from DESC`,
    params
  );
  return rows;
}

async function setRate({ fuelType, rate }, actorId) {
  const prevRes = await db.query(
    `SELECT rate FROM fuel_rates WHERE fuel_type = $1 ORDER BY effective_from DESC LIMIT 1`,
    [fuelType]
  );
  const oldRate = prevRes.rows[0]?.rate ?? null;

  const { rows } = await db.query(
    `INSERT INTO fuel_rates (fuel_type, rate, created_by) VALUES ($1,$2,$3) RETURNING *`,
    [fuelType, rate, actorId]
  );
  return { ...rows[0], oldRate };
}

module.exports = {
  list, getById, create, update, remove, addPurchase, listPurchases,
  getCurrentRates, getRateHistory, setRate,
};
