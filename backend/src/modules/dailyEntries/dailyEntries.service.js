const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');
const { computeDailyEntry, denominationTotal, round2 } = require('../../utils/calculations');
const inventoryService = require('../inventory/inventory.service');
const notificationsService = require('../notifications/notifications.service');
const customersService = require('../customers/customers.service');

const SELECT = `
  de.id, de.entry_date, de.shift_id, s.name AS shift_name, de.nozzle_id, n.nozzle_number, n.fuel_type,
  de.operator_id, u.name AS operator_name,
  de.opening_meter, de.closing_meter, de.testing_liters, de.fuel_rate, de.sales_liters, de.sales_value,
  de.inventory_value, de.expense_amount, de.upi_amount, de.credit_amount, de.cash_amount, de.received_cash, de.difference,
  de.status, de.remarks, de.rejection_reason, de.approved_by, de.approved_at, de.created_at
`;

async function getOpeningMeter(nozzleId) {
  const { rows } = await db.query(
    `SELECT closing_meter FROM daily_entries
     WHERE nozzle_id = $1 AND status != 'rejected'
     ORDER BY entry_date DESC, created_at DESC LIMIT 1`,
    [nozzleId]
  );
  return rows[0] ? Number(rows[0].closing_meter) : 0;
}

async function getCurrentRate(fuelType) {
  const { rows } = await db.query(
    `SELECT rate FROM fuel_rates WHERE fuel_type = $1 ORDER BY effective_from DESC LIMIT 1`,
    [fuelType]
  );
  if (!rows[0]) throw new ApiError(400, `No fuel rate configured for ${fuelType}`);
  return Number(rows[0].rate);
}

async function list({ actorRole, actorId, date, from, to, shiftId, operatorId, nozzleId, status }) {
  const conditions = [];
  const params = [];

  if (actorRole === 'operator') {
    params.push(actorId);
    conditions.push(`de.operator_id = $${params.length}`);
  } else if (operatorId) {
    params.push(operatorId);
    conditions.push(`de.operator_id = $${params.length}`);
  }

  if (date) { params.push(date); conditions.push(`de.entry_date = $${params.length}`); }
  if (from) { params.push(from); conditions.push(`de.entry_date >= $${params.length}`); }
  if (to) { params.push(to); conditions.push(`de.entry_date <= $${params.length}`); }
  if (shiftId) { params.push(shiftId); conditions.push(`de.shift_id = $${params.length}`); }
  if (nozzleId) { params.push(nozzleId); conditions.push(`de.nozzle_id = $${params.length}`); }
  if (status) { params.push(status); conditions.push(`de.status = $${params.length}`); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(
    `SELECT ${SELECT} FROM daily_entries de
     JOIN shifts s ON s.id = de.shift_id
     JOIN nozzles n ON n.id = de.nozzle_id
     JOIN users u ON u.id = de.operator_id
     ${where} ORDER BY de.entry_date DESC, de.created_at DESC`,
    params
  );
  return rows;
}

async function getById(id) {
  const { rows } = await db.query(
    `SELECT ${SELECT} FROM daily_entries de
     JOIN shifts s ON s.id = de.shift_id JOIN nozzles n ON n.id = de.nozzle_id JOIN users u ON u.id = de.operator_id
     WHERE de.id = $1`,
    [id]
  );
  if (!rows[0]) throw new ApiError(404, 'Daily entry not found');

  const [denomRes, upiRes, oilRes, expenseRes] = await Promise.all([
    db.query('SELECT * FROM cash_denominations WHERE daily_entry_id = $1', [id]),
    db.query('SELECT * FROM upi_transactions WHERE daily_entry_id = $1 ORDER BY created_at', [id]),
    db.query(
      `SELECT it.*, i.name AS item_name FROM inventory_transactions it JOIN inventory_items i ON i.id = it.item_id
       WHERE it.daily_entry_id = $1`,
      [id]
    ),
    db.query('SELECT * FROM shift_expenses WHERE daily_entry_id = $1 ORDER BY created_at', [id]),
  ]);

  return {
    ...rows[0], denomination: denomRes.rows[0] || null, upiBreakdown: upiRes.rows, oilSales: oilRes.rows,
    expenses: expenseRes.rows,
  };
}

/**
 * Operator submits a shift's Daily Entry card. Creates the entry as 'pending',
 * plus its cash denomination breakdown, UPI breakdown, and any oil/lube sales
 * (which atomically deduct inventory) — all in a single DB transaction.
 */
async function create({ entryDate, shiftId, nozzleId, closingMeter, testingLiters, upiAmount, upiBreakdown, denomination, oilSales, expenses, remarks }, operatorId) {
  const nozzleRes = await db.query('SELECT * FROM nozzles WHERE id = $1', [nozzleId]);
  const nozzle = nozzleRes.rows[0];
  if (!nozzle) throw new ApiError(404, 'Nozzle not found');
  if (nozzle.assigned_operator_id !== operatorId) {
    throw new ApiError(403, 'You are not assigned to this nozzle — ask your admin/manager to assign it under Operator Management.');
  }

  const operatorRes = await db.query('SELECT default_shift_id FROM users WHERE id = $1', [operatorId]);
  const defaultShiftId = operatorRes.rows[0]?.default_shift_id;
  if (defaultShiftId && defaultShiftId !== shiftId) {
    throw new ApiError(403, 'This is not your assigned shift — ask your admin/manager to update it under Operator Management.');
  }

  const openingMeter = await getOpeningMeter(nozzleId);
  if (Number(closingMeter) < openingMeter) {
    throw new ApiError(400, `Closing meter (${closingMeter}) cannot be less than opening meter (${openingMeter})`);
  }
  const fuelRate = await getCurrentRate(nozzle.fuel_type);
  const receivedCash = denomination ? denominationTotal(denomination) : 0;
  const validOilSales = Array.isArray(oilSales) ? oilSales.filter((r) => r.itemId && Number(r.quantity) > 0) : [];
  const validExpenses = Array.isArray(expenses)
    ? expenses.filter((e) => Number(e.amount) > 0 && String(e.description || '').trim())
    : [];
  const expenseAmount = round2(validExpenses.reduce((sum, e) => sum + Number(e.amount), 0));

  return db.withTransaction(async (client) => {
    // Credit Given is never typed by hand — it's the sum of today's Quick Credit Entries not yet tied to a
    // shift, read and tagged inside this transaction so a concurrent Quick Credit Entry can't slip in uncounted.
    const creditAmount = await customersService.getPendingCreditTotal(operatorId, entryDate, client);

    // Inventory (oil/lube/coolant/etc.) sales feed straight into Expected Cash, so their value must be known
    // before the daily_entries row is written. Lock each item's rate here — inventoryService.sell() below
    // re-locks the same rows to actually deduct stock, safe within a single transaction.
    let inventoryValue = 0;
    for (const item of validOilSales) {
      const { rows } = await client.query('SELECT sale_rate FROM inventory_items WHERE id = $1 FOR UPDATE', [item.itemId]);
      if (!rows[0]) throw new ApiError(404, `Inventory item not found: ${item.itemId}`);
      inventoryValue += Number(rows[0].sale_rate) * Number(item.quantity);
    }
    inventoryValue = round2(inventoryValue);

    const calc = computeDailyEntry({
      openingMeter, closingMeter, testingLiters, fuelRate, upiAmount, creditAmount, inventoryValue, expenseAmount, receivedCash,
    });

    const entryRes = await client.query(
      `INSERT INTO daily_entries
        (entry_date, shift_id, nozzle_id, operator_id, opening_meter, closing_meter, testing_liters, fuel_rate,
         sales_value, inventory_value, expense_amount, upi_amount, credit_amount, cash_amount, received_cash, difference, status, remarks)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'pending',$17)
       RETURNING id`,
      [entryDate, shiftId, nozzleId, operatorId, openingMeter, closingMeter, testingLiters || 0, fuelRate,
        calc.salesValue, inventoryValue, expenseAmount, upiAmount || 0, creditAmount, calc.cashAmount, receivedCash, calc.difference, remarks || null]
    );
    const entryId = entryRes.rows[0].id;

    await customersService.tagPendingCreditToEntry(operatorId, entryDate, entryId, client);

    if (denomination) {
      const d = denomination;
      await client.query(
        `INSERT INTO cash_denominations (daily_entry_id, note_500, note_200, note_100, note_50, note_20, note_10, note_5, note_2, note_1, total)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [entryId, d.note_500 || 0, d.note_200 || 0, d.note_100 || 0, d.note_50 || 0, d.note_20 || 0,
          d.note_10 || 0, d.note_5 || 0, d.note_2 || 0, d.note_1 || 0, receivedCash]
      );
    }

    if (Array.isArray(upiBreakdown)) {
      for (const u of upiBreakdown) {
        await client.query(
          `INSERT INTO upi_transactions (daily_entry_id, amount, note) VALUES ($1,$2,$3)`,
          [entryId, u.amount, u.note || null]
        );
      }
    }

    for (const item of validOilSales) {
      await inventoryService.sell(item.itemId, { quantity: item.quantity, dailyEntryId: entryId }, operatorId, client);
    }

    for (const expense of validExpenses) {
      await client.query(
        `INSERT INTO shift_expenses (daily_entry_id, operator_id, amount, description) VALUES ($1,$2,$3,$4)`,
        [entryId, operatorId, expense.amount, expense.description.trim()]
      );
    }

    return entryId;
  }).then((id) => getById(id));
}

async function update(id, payload, operatorId) {
  const existing = await getById(id);
  if (existing.operator_id !== operatorId) throw new ApiError(403, 'Not your entry');
  if (!['pending', 'rejected'].includes(existing.status)) {
    throw new ApiError(400, 'Only pending or rejected entries can be edited');
  }
  // Resubmit as a fresh pending entry with updated figures — remove old rows, keep same id.
  await db.query('DELETE FROM daily_entries WHERE id = $1', [id]);
  return create(payload, operatorId);
}

async function approve(id, approverId) {
  const entry = await getById(id);
  if (entry.status !== 'pending') throw new ApiError(400, 'Only pending entries can be approved');
  await db.query(
    `UPDATE daily_entries SET status = 'approved', approved_by = $1, approved_at = now(), rejection_reason = NULL WHERE id = $2`,
    [approverId, id]
  );
  await notificationsService.create({
    userId: entry.operator_id, type: 'approval', title: 'Daily entry approved',
    message: `Your ${entry.shift_name} entry for nozzle ${entry.nozzle_number} on ${entry.entry_date} was approved.`,
  });
  return getById(id);
}

async function reject(id, reason, approverId) {
  const entry = await getById(id);
  if (entry.status !== 'pending') throw new ApiError(400, 'Only pending entries can be rejected');
  if (!reason) throw new ApiError(400, 'Rejection reason is required');
  await db.query(
    `UPDATE daily_entries SET status = 'rejected', approved_by = $1, approved_at = now(), rejection_reason = $2 WHERE id = $3`,
    [approverId, reason, id]
  );
  await notificationsService.create({
    userId: entry.operator_id, type: 'rejection', title: 'Daily entry rejected',
    message: `Your ${entry.shift_name} entry for nozzle ${entry.nozzle_number} on ${entry.entry_date} was rejected: ${reason}`,
  });
  return getById(id);
}

module.exports = { list, getById, getOpeningMeter, getCurrentRate, create, update, approve, reject };
