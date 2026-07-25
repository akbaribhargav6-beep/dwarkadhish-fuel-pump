const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');
const { round2 } = require('../../utils/calculations');
const notificationsService = require('../notifications/notifications.service');

async function generateCustomerCode(client) {
  const { rows } = await client.query(`SELECT customer_code FROM customers ORDER BY created_at DESC LIMIT 1`);
  const last = rows[0]?.customer_code;
  const nextNum = last ? Number(last.split('-')[1]) + 1 : 1;
  return `CUST-${String(nextNum).padStart(4, '0')}`;
}

async function list({ search, status }) {
  const conditions = [];
  const params = [];
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR mobile ILIKE $${params.length} OR vehicle_number ILIKE $${params.length} OR customer_code ILIKE $${params.length})`);
  }
  if (status) { params.push(status); conditions.push(`status = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(`SELECT * FROM customers ${where} ORDER BY created_at DESC`, params);
  return rows;
}

// Operator-facing: name + mobile only, no limit/balance (per spec).
async function listForOperator(search) {
  const params = [];
  let where = `WHERE status = 'active'`;
  if (search) { params.push(`%${search}%`); where += ` AND (name ILIKE $${params.length} OR mobile ILIKE $${params.length} OR vehicle_number ILIKE $${params.length})`; }
  const { rows } = await db.query(
    `SELECT id, customer_code, name, mobile, vehicle_number FROM customers ${where} ORDER BY name`,
    params
  );
  return rows;
}

async function getById(id) {
  const { rows } = await db.query('SELECT * FROM customers WHERE id = $1', [id]);
  if (!rows[0]) throw new ApiError(404, 'Customer not found');
  return rows[0];
}

async function create({ name, mobile, vehicleNumber, address, creditLimit }, actorId) {
  return db.withTransaction(async (client) => {
    const code = await generateCustomerCode(client);
    const { rows } = await client.query(
      `INSERT INTO customers (customer_code, name, mobile, vehicle_number, address, credit_limit, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [code, name, mobile, vehicleNumber || null, address || null, creditLimit || 0, actorId]
    );
    return rows[0];
  });
}

async function update(id, { name, mobile, vehicleNumber, address, creditLimit, status }) {
  await getById(id);
  const { rows } = await db.query(
    `UPDATE customers SET name = COALESCE($1,name), mobile = COALESCE($2,mobile),
     vehicle_number = COALESCE($3,vehicle_number), address = COALESCE($4,address),
     credit_limit = COALESCE($5,credit_limit), status = COALESCE($6,status)
     WHERE id = $7 RETURNING *`,
    [name, mobile, vehicleNumber, address, creditLimit, status, id]
  );
  return rows[0];
}

async function remove(id) {
  await getById(id);
  await db.query('DELETE FROM customers WHERE id = $1', [id]);
}

async function generateReceiptNo(client) {
  const { rows } = await client.query(`SELECT receipt_no FROM credit_transactions ORDER BY created_at DESC LIMIT 1`);
  const last = rows[0]?.receipt_no;
  const nextNum = last ? Number(last.split('-')[1]) + 1 : 1;
  return `RCT-${String(nextNum).padStart(6, '0')}`;
}

/**
 * Records a credit (fuel/goods given on credit) or a payment (customer paying down balance).
 * Updates customers.outstanding_balance atomically.
 */
async function addTransaction(customerId, { type, amount, liters, fuelType, vehicleNumber, remarks, dailyEntryId }, actorId) {
  if (!['credit', 'payment'].includes(type)) throw new ApiError(400, 'type must be credit or payment');
  if (Number(amount) <= 0) throw new ApiError(400, 'amount must be positive');

  return db.withTransaction(async (client) => {
    const custRes = await client.query('SELECT * FROM customers WHERE id = $1 FOR UPDATE', [customerId]);
    const customer = custRes.rows[0];
    if (!customer) throw new ApiError(404, 'Customer not found');

    const delta = type === 'credit' ? Number(amount) : -Number(amount);
    const balanceAfter = round2(Number(customer.outstanding_balance) + delta);

    if (type === 'credit' && balanceAfter > Number(customer.credit_limit) && Number(customer.credit_limit) > 0) {
      throw new ApiError(400, `Transaction exceeds credit limit (limit: ${customer.credit_limit}, would be: ${balanceAfter})`);
    }

    const receiptNo = await generateReceiptNo(client);
    const txRes = await client.query(
      `INSERT INTO credit_transactions (customer_id, daily_entry_id, type, amount, liters, fuel_type, vehicle_number, balance_after, receipt_no, remarks, operator_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [customerId, dailyEntryId || null, type, amount, liters || null, fuelType || null, vehicleNumber || customer.vehicle_number || null,
        balanceAfter, receiptNo, remarks || null, actorId]
    );
    await client.query('UPDATE customers SET outstanding_balance = $1 WHERE id = $2', [balanceAfter, customerId]);

    if (type === 'credit' && Number(customer.credit_limit) > 0 && balanceAfter >= Number(customer.credit_limit) * 0.9) {
      await notificationsService.create({
        role: 'admin', type: 'credit_alert', title: 'Customer nearing credit limit',
        message: `${customer.name} (${customer.customer_code}) balance is ${balanceAfter} of ${customer.credit_limit} limit.`,
      });
    }

    return { ...txRes.rows[0], customer_name: customer.name, customer_code: customer.customer_code };
  });
}

async function ledger(customerId) {
  await getById(customerId);
  const { rows } = await db.query(
    `SELECT ct.*, u.name AS operator_name FROM credit_transactions ct
     LEFT JOIN users u ON u.id = ct.operator_id
     WHERE ct.customer_id = $1 ORDER BY ct.created_at DESC`,
    [customerId]
  );
  return rows;
}

/** Today's credit given by this operator that hasn't yet been attributed to a submitted Daily Entry. */
async function getPendingCreditTotal(operatorId, date, executor = db) {
  const { rows } = await executor.query(
    `SELECT COALESCE(SUM(amount),0) AS total FROM credit_transactions
     WHERE operator_id = $1 AND type = 'credit' AND daily_entry_id IS NULL AND created_at::date = $2`,
    [operatorId, date]
  );
  return Number(rows[0].total);
}

/** Attributes today's still-unassigned credit transactions to the Daily Entry that was just submitted. */
async function tagPendingCreditToEntry(operatorId, date, entryId, executor) {
  await executor.query(
    `UPDATE credit_transactions SET daily_entry_id = $1
     WHERE operator_id = $2 AND type = 'credit' AND daily_entry_id IS NULL AND created_at::date = $3`,
    [entryId, operatorId, date]
  );
}

async function getTodaysEntriesForOperator(operatorId, date) {
  const { rows } = await db.query(
    `SELECT ct.*, c.name AS customer_name, c.customer_code FROM credit_transactions ct
     JOIN customers c ON c.id = ct.customer_id
     WHERE ct.operator_id = $1 AND ct.created_at::date = $2
     ORDER BY ct.created_at DESC`,
    [operatorId, date]
  );
  return rows;
}

async function outstandingReport() {
  const { rows } = await db.query(
    `SELECT id, customer_code, name, mobile, vehicle_number, credit_limit, outstanding_balance
     FROM customers WHERE outstanding_balance > 0 ORDER BY outstanding_balance DESC`
  );
  return rows;
}

module.exports = {
  list, listForOperator, getById, create, update, remove, addTransaction, ledger, outstandingReport,
  getPendingCreditTotal, tagPendingCreditToEntry, getTodaysEntriesForOperator,
};
