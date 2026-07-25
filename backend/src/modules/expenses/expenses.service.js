const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');
const { round2 } = require('../../utils/calculations');

const SELECT = `
  se.id, se.daily_entry_id, se.amount, se.description, se.created_at, se.updated_at,
  se.operator_id, u.name AS operator_name,
  de.entry_date, de.shift_id, s.name AS shift_name, de.nozzle_id, n.nozzle_number
`;

async function list({ from, to, operatorId, dailyEntryId }) {
  const conditions = [];
  const params = [];
  if (from) { params.push(from); conditions.push(`de.entry_date >= $${params.length}`); }
  if (to) { params.push(to); conditions.push(`de.entry_date <= $${params.length}`); }
  if (operatorId) { params.push(operatorId); conditions.push(`se.operator_id = $${params.length}`); }
  if (dailyEntryId) { params.push(dailyEntryId); conditions.push(`se.daily_entry_id = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT ${SELECT} FROM shift_expenses se
     JOIN daily_entries de ON de.id = se.daily_entry_id
     JOIN shifts s ON s.id = de.shift_id
     JOIN nozzles n ON n.id = de.nozzle_id
     JOIN users u ON u.id = se.operator_id
     ${where} ORDER BY se.created_at DESC`,
    params
  );
  return rows;
}

async function getById(id) {
  const { rows } = await db.query(
    `SELECT ${SELECT} FROM shift_expenses se
     JOIN daily_entries de ON de.id = se.daily_entry_id
     JOIN shifts s ON s.id = de.shift_id JOIN nozzles n ON n.id = de.nozzle_id JOIN users u ON u.id = se.operator_id
     WHERE se.id = $1`,
    [id]
  );
  if (!rows[0]) throw new ApiError(404, 'Expense not found');
  return rows[0];
}

/** Re-sums shift_expenses for a daily entry and recomputes cash_amount/difference to match — so an
 *  admin/manager edit or delete never leaves the entry's cash reconciliation silently stale. */
async function recomputeEntryTotals(dailyEntryId, client) {
  const entryRes = await client.query('SELECT * FROM daily_entries WHERE id = $1 FOR UPDATE', [dailyEntryId]);
  const entry = entryRes.rows[0];
  if (!entry) return;

  const sumRes = await client.query(
    `SELECT COALESCE(SUM(amount),0) AS total FROM shift_expenses WHERE daily_entry_id = $1`,
    [dailyEntryId]
  );
  const expenseAmount = round2(Number(sumRes.rows[0].total));
  const cashAmount = round2(
    Number(entry.sales_value) + Number(entry.inventory_value) - Number(entry.upi_amount) - Number(entry.credit_amount) - expenseAmount
  );
  const difference = round2(Number(entry.received_cash) - cashAmount);

  await client.query(
    `UPDATE daily_entries SET expense_amount = $1, cash_amount = $2, difference = $3 WHERE id = $4`,
    [expenseAmount, cashAmount, difference, dailyEntryId]
  );
}

async function update(id, { amount, description }) {
  const existing = await getById(id);
  if (Number(amount) <= 0) throw new ApiError(400, 'Amount must be positive');
  if (!String(description || '').trim()) throw new ApiError(400, 'Description is required');

  return db.withTransaction(async (client) => {
    await client.query('UPDATE shift_expenses SET amount = $1, description = $2 WHERE id = $3', [amount, description.trim(), id]);
    await recomputeEntryTotals(existing.daily_entry_id, client);
  }).then(() => ({ ...existing, amount, description: description.trim() }));
}

async function remove(id) {
  const existing = await getById(id);
  await db.withTransaction(async (client) => {
    await client.query('DELETE FROM shift_expenses WHERE id = $1', [id]);
    await recomputeEntryTotals(existing.daily_entry_id, client);
  });
  return existing;
}

module.exports = { list, getById, update, remove };
