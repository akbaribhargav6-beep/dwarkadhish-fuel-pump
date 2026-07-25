const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');
const notificationsService = require('../notifications/notifications.service');

async function list({ category, lowStockOnly }) {
  const conditions = [];
  const params = [];
  if (category) { params.push(category); conditions.push(`category = $${params.length}`); }
  if (lowStockOnly === 'true' || lowStockOnly === true) conditions.push('stock_qty <= low_stock_threshold');
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(`SELECT * FROM inventory_items ${where} ORDER BY name`, params);
  return rows;
}

async function getById(id) {
  const { rows } = await db.query('SELECT * FROM inventory_items WHERE id = $1', [id]);
  if (!rows[0]) throw new ApiError(404, 'Inventory item not found');
  return rows[0];
}

async function create({ name, category, unit, purchaseRate, saleRate, stockQty, lowStockThreshold }) {
  const { rows } = await db.query(
    `INSERT INTO inventory_items (name, category, unit, purchase_rate, sale_rate, stock_qty, low_stock_threshold)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [name, category, unit || 'pcs', purchaseRate || 0, saleRate || 0, stockQty || 0, lowStockThreshold || 5]
  );
  return rows[0];
}

async function update(id, { name, unit, purchaseRate, saleRate, lowStockThreshold }) {
  await getById(id);
  const { rows } = await db.query(
    `UPDATE inventory_items SET name = COALESCE($1,name), unit = COALESCE($2,unit),
     purchase_rate = COALESCE($3,purchase_rate), sale_rate = COALESCE($4,sale_rate),
     low_stock_threshold = COALESCE($5,low_stock_threshold) WHERE id = $6 RETURNING *`,
    [name, unit, purchaseRate, saleRate, lowStockThreshold, id]
  );
  return rows[0];
}

async function remove(id) {
  await getById(id);
  await db.query('DELETE FROM inventory_items WHERE id = $1', [id]);
}

async function purchase(itemId, { quantity, rate }, actorId) {
  const item = await getById(itemId);
  return db.withTransaction(async (client) => {
    const txRes = await client.query(
      `INSERT INTO inventory_transactions (item_id, type, quantity, rate, created_by)
       VALUES ($1,'purchase',$2,$3,$4) RETURNING *`,
      [itemId, quantity, rate ?? item.purchase_rate, actorId]
    );
    await client.query('UPDATE inventory_items SET stock_qty = stock_qty + $1 WHERE id = $2', [quantity, itemId]);
    return txRes.rows[0];
  });
}

/**
 * Records a sale and decrements stock atomically. Optionally linked to a daily entry
 * (Operator's "Oil & Lubes Sales" section). Runs inside an existing client if provided,
 * so it can be called from within the Daily Entry submit transaction.
 */
async function sell(itemId, { quantity, dailyEntryId }, actorId, client = db) {
  const itemRes = await client.query('SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE', [itemId]);
  const item = itemRes.rows[0];
  if (!item) throw new ApiError(404, 'Inventory item not found');
  if (Number(item.stock_qty) < Number(quantity)) {
    throw new ApiError(400, `Insufficient stock for ${item.name}: have ${item.stock_qty}, need ${quantity}`);
  }
  const txRes = await client.query(
    `INSERT INTO inventory_transactions (item_id, type, quantity, rate, daily_entry_id, created_by)
     VALUES ($1,'sale',$2,$3,$4,$5) RETURNING *`,
    [itemId, quantity, item.sale_rate, dailyEntryId || null, actorId]
  );
  await client.query('UPDATE inventory_items SET stock_qty = stock_qty - $1 WHERE id = $2', [quantity, itemId]);

  const remainingStock = Number(item.stock_qty) - Number(quantity);
  if (remainingStock <= Number(item.low_stock_threshold)) {
    await notificationsService.create({
      role: 'admin', type: 'low_stock', title: 'Low stock alert',
      message: `${item.name} is low on stock (${remainingStock} ${item.unit} remaining).`,
    });
  }

  return { ...txRes.rows[0], item_name: item.name };
}

async function transactions({ itemId, type, from, to }) {
  const conditions = [];
  const params = [];
  if (itemId) { params.push(itemId); conditions.push(`it.item_id = $${params.length}`); }
  if (type) { params.push(type); conditions.push(`it.type = $${params.length}`); }
  if (from) { params.push(from); conditions.push(`it.created_at >= $${params.length}`); }
  if (to) { params.push(to); conditions.push(`it.created_at <= $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(
    `SELECT it.*, i.name AS item_name, i.category, u.name AS created_by_name
     FROM inventory_transactions it
     JOIN inventory_items i ON i.id = it.item_id
     LEFT JOIN users u ON u.id = it.created_by
     ${where} ORDER BY it.created_at DESC`,
    params
  );
  return rows;
}

module.exports = { list, getById, create, update, remove, purchase, sell, transactions };
