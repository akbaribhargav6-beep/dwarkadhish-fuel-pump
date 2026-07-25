const db = require('../../config/db');
const { ApiError } = require('../../utils/apiResponse');

function buildEntryFilters({ from, to, shiftId, operatorId, nozzleId, fuelType }, startIndex = 1) {
  const conditions = [`de.status = 'approved'`];
  const params = [];
  let i = startIndex;
  if (from) { params.push(from); conditions.push(`de.entry_date >= $${i++}`); }
  if (to) { params.push(to); conditions.push(`de.entry_date <= $${i++}`); }
  if (shiftId) { params.push(shiftId); conditions.push(`de.shift_id = $${i++}`); }
  if (operatorId) { params.push(operatorId); conditions.push(`de.operator_id = $${i++}`); }
  if (nozzleId) { params.push(nozzleId); conditions.push(`de.nozzle_id = $${i++}`); }
  if (fuelType) { params.push(fuelType); conditions.push(`n.fuel_type = $${i++}`); }
  return { where: `WHERE ${conditions.join(' AND ')}`, params };
}

// Row-level daily entry report — basis for daily/shift/nozzle/fuel-sales/cash/upi/credit/difference/testing.
async function dailyEntriesReport(filters) {
  const { where, params } = buildEntryFilters(filters);
  const { rows } = await db.query(
    `SELECT de.entry_date, s.name AS shift_name, n.nozzle_number, n.fuel_type, u.name AS operator_name,
            de.opening_meter, de.closing_meter, de.testing_liters, de.fuel_rate,
            de.sales_liters, de.sales_value, de.inventory_value, de.expense_amount, de.upi_amount, de.credit_amount, de.cash_amount,
            de.received_cash, de.difference, de.status
     FROM daily_entries de
     JOIN shifts s ON s.id = de.shift_id
     JOIN nozzles n ON n.id = de.nozzle_id
     JOIN users u ON u.id = de.operator_id
     ${where}
     ORDER BY de.entry_date DESC, s.sequence`,
    params
  );
  return rows;
}

async function operatorPerformanceReport(filters) {
  const { where, params } = buildEntryFilters(filters);
  const { rows } = await db.query(
    `SELECT u.name AS operator_name,
            COUNT(de.id) AS total_entries,
            COALESCE(SUM(de.sales_liters),0) AS total_liters,
            COALESCE(SUM(de.sales_value),0) AS total_sales,
            COALESCE(SUM(de.expense_amount),0) AS total_expenses,
            COALESCE(SUM(de.difference),0) AS total_difference,
            COALESCE(AVG(de.difference),0) AS avg_difference
     FROM daily_entries de JOIN nozzles n ON n.id = de.nozzle_id JOIN users u ON u.id = de.operator_id
     ${where}
     GROUP BY u.name ORDER BY total_sales DESC`,
    params
  );
  return rows;
}

async function monthlyReport(filters) {
  const { where, params } = buildEntryFilters(filters);
  const { rows } = await db.query(
    `SELECT to_char(de.entry_date, 'YYYY-MM') AS month,
            COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type='petrol'),0) AS petrol_liters,
            COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type='diesel'),0) AS diesel_liters,
            COALESCE(SUM(de.sales_value),0) AS total_sales,
            COALESCE(SUM(de.cash_amount),0) AS total_cash,
            COALESCE(SUM(de.upi_amount),0) AS total_upi,
            COALESCE(SUM(de.credit_amount),0) AS total_credit
     FROM daily_entries de JOIN nozzles n ON n.id = de.nozzle_id
     ${where}
     GROUP BY month ORDER BY month DESC`,
    params
  );
  return rows;
}

async function yearlyReport(filters) {
  const { where, params } = buildEntryFilters(filters);
  const { rows } = await db.query(
    `SELECT to_char(de.entry_date, 'YYYY') AS year,
            COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type='petrol'),0) AS petrol_liters,
            COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type='diesel'),0) AS diesel_liters,
            COALESCE(SUM(de.sales_value),0) AS total_sales
     FROM daily_entries de JOIN nozzles n ON n.id = de.nozzle_id
     ${where}
     GROUP BY year ORDER BY year DESC`,
    params
  );
  return rows;
}

async function employeeReport() {
  const { rows } = await db.query(
    `SELECT u.id, u.login_id, u.role, u.name, u.phone, u.status, ed.date_of_joining, ed.monthly_salary
     FROM users u LEFT JOIN employee_details ed ON ed.user_id = u.id
     WHERE u.role IN ('manager','operator') ORDER BY u.name`
  );
  return rows;
}

async function attendanceReport({ from, to }) {
  const { rows } = await db.query(
    `SELECT u.name AS employee_name, a.date, s.name AS shift_name, a.login_time, a.logout_time, a.working_hours
     FROM attendance a JOIN users u ON u.id = a.employee_id LEFT JOIN shifts s ON s.id = a.shift_id
     WHERE a.date BETWEEN $1 AND $2 ORDER BY a.date DESC`,
    [from || '1900-01-01', to || '2999-12-31']
  );
  return rows;
}

async function salaryReport({ from, to }) {
  const { rows } = await db.query(
    `SELECT u.name AS employee_name, sa.month, sa.year, sa.basic, sa.allowances, sa.deductions, sa.net_salary, sa.paid, sa.paid_on
     FROM salaries sa JOIN users u ON u.id = sa.employee_id
     WHERE make_date(sa.year, sa.month, 1) BETWEEN COALESCE($1::date, '1900-01-01') AND COALESCE($2::date, '2999-12-31')
     ORDER BY sa.year DESC, sa.month DESC`,
    [from || null, to || null]
  );
  return rows;
}

async function creditReport({ from, to }) {
  const { rows } = await db.query(
    `SELECT c.name AS customer_name, c.customer_code, ct.type, ct.amount, ct.balance_after, ct.receipt_no, ct.created_at
     FROM credit_transactions ct JOIN customers c ON c.id = ct.customer_id
     WHERE ct.created_at::date BETWEEN COALESCE($1::date,'1900-01-01') AND COALESCE($2::date,'2999-12-31')
     ORDER BY ct.created_at DESC`,
    [from || null, to || null]
  );
  return rows;
}

async function customerLedgerReport(customerId) {
  if (!customerId) throw new ApiError(400, 'customerId is required for customer-ledger report');
  const { rows } = await db.query(
    `SELECT ct.*, u.name AS operator_name FROM credit_transactions ct LEFT JOIN users u ON u.id = ct.operator_id
     WHERE ct.customer_id = $1 ORDER BY ct.created_at DESC`,
    [customerId]
  );
  return rows;
}

async function inventoryReport() {
  const { rows } = await db.query(
    `SELECT i.name, i.category, i.unit, i.stock_qty, i.low_stock_threshold, i.purchase_rate, i.sale_rate,
            COALESCE(SUM(it.quantity) FILTER (WHERE it.type='sale'),0) AS total_sold,
            COALESCE(SUM(it.quantity) FILTER (WHERE it.type='purchase'),0) AS total_purchased
     FROM inventory_items i LEFT JOIN inventory_transactions it ON it.item_id = i.id
     GROUP BY i.id ORDER BY i.name`
  );
  return rows;
}

async function fuelStockReport() {
  const { rows } = await db.query(
    `SELECT t.name, t.fuel_type, t.capacity, t.current_stock, t.low_stock_threshold,
            ROUND((t.current_stock / NULLIF(t.capacity,0)) * 100, 1) AS fill_percent
     FROM tanks t ORDER BY t.name`
  );
  return rows;
}

async function expensesReport({ from, to, operatorId }) {
  const conditions = [];
  const params = [];
  if (from) { params.push(from); conditions.push(`de.entry_date >= $${params.length}`); }
  if (to) { params.push(to); conditions.push(`de.entry_date <= $${params.length}`); }
  if (operatorId) { params.push(operatorId); conditions.push(`se.operator_id = $${params.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT de.entry_date, s.name AS shift_name, n.nozzle_number, u.name AS operator_name,
            se.amount, se.description, se.created_at
     FROM shift_expenses se
     JOIN daily_entries de ON de.id = se.daily_entry_id
     JOIN shifts s ON s.id = de.shift_id
     JOIN nozzles n ON n.id = de.nozzle_id
     JOIN users u ON u.id = se.operator_id
     ${where}
     ORDER BY se.created_at DESC`,
    params
  );
  return rows;
}

/**
 * 24-Hour Consolidated Report summary — combines all 3 shifts (and any date range /
 * operator / nozzle / fuel-type filter) into one set of daily-business totals.
 * Detail rows are the existing 'daily' report (dailyEntriesReport) re-fetched by the caller.
 */
async function consolidatedSummary(filters) {
  const { where, params } = buildEntryFilters(filters);
  const { rows } = await db.query(
    `SELECT
       COUNT(de.id) AS total_entries,
       COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type = 'petrol'), 0) AS petrol_liters,
       COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type = 'diesel'), 0) AS diesel_liters,
       COALESCE(SUM(de.sales_value) FILTER (WHERE n.fuel_type = 'petrol'), 0) AS petrol_sales_value,
       COALESCE(SUM(de.sales_value) FILTER (WHERE n.fuel_type = 'diesel'), 0) AS diesel_sales_value,
       COALESCE(SUM(de.testing_liters), 0) AS total_testing,
       COALESCE(SUM(de.sales_value), 0) AS total_fuel_sales,
       COALESCE(SUM(de.inventory_value), 0) AS total_inventory_sales,
       COALESCE(SUM(de.sales_value) + SUM(de.inventory_value), 0) AS total_sales,
       COALESCE(SUM(de.upi_amount), 0) AS total_upi,
       COALESCE(SUM(de.credit_amount), 0) AS total_credit,
       COALESCE(SUM(de.expense_amount), 0) AS total_expenses,
       COALESCE(SUM(de.cash_amount), 0) AS total_expected_cash,
       COALESCE(SUM(de.received_cash), 0) AS total_received_cash,
       COALESCE(SUM(de.difference), 0) AS total_difference
     FROM daily_entries de
     JOIN nozzles n ON n.id = de.nozzle_id
     ${where}`,
    params
  );
  return rows[0];
}

async function tankReport() {
  const { rows } = await db.query(
    `SELECT t.name AS tank_name, tp.quantity, tp.rate, tp.amount, tp.supplier, tp.invoice_no, tp.purchase_date
     FROM tank_purchases tp JOIN tanks t ON t.id = tp.tank_id
     ORDER BY tp.purchase_date DESC`
  );
  return rows;
}

const REPORT_MAP = {
  daily: dailyEntriesReport,
  shift: dailyEntriesReport,
  nozzle: dailyEntriesReport,
  'fuel-sales': dailyEntriesReport,
  cash: dailyEntriesReport,
  upi: dailyEntriesReport,
  credit: creditReport,
  difference: dailyEntriesReport,
  testing: dailyEntriesReport,
  'operator-performance': operatorPerformanceReport,
  monthly: monthlyReport,
  yearly: yearlyReport,
  employee: employeeReport,
  attendance: attendanceReport,
  salary: salaryReport,
  'customer-ledger': (filters) => customerLedgerReport(filters.customerId),
  inventory: inventoryReport,
  'fuel-stock': fuelStockReport,
  tank: tankReport,
  expenses: expensesReport,
};

async function getReport(type, filters) {
  const fn = REPORT_MAP[type];
  if (!fn) throw new ApiError(400, `Unknown report type: ${type}`);
  return fn(filters);
}

module.exports = { getReport, REPORT_TYPES: Object.keys(REPORT_MAP), consolidatedSummary };
