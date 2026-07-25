const db = require('../../config/db');

/** Whole-day totals across all approved entries for a date. */
async function daySummary(date) {
  const { rows } = await db.query(
    `SELECT
       COALESCE(SUM(sales_liters) FILTER (WHERE fuel_type = 'petrol'), 0) AS total_petrol_liters,
       COALESCE(SUM(sales_liters) FILTER (WHERE fuel_type = 'diesel'), 0) AS total_diesel_liters,
       COALESCE(SUM(cash_amount), 0) AS total_cash,
       COALESCE(SUM(upi_amount), 0) AS total_upi,
       COALESCE(SUM(credit_amount), 0) AS total_credit,
       COALESCE(SUM(testing_liters), 0) AS total_testing,
       COALESCE(SUM(sales_value), 0) AS total_sales,
       COALESCE(SUM(expense_amount), 0) AS total_expenses,
       COALESCE(SUM(difference), 0) AS total_difference
     FROM daily_entries de JOIN nozzles n ON n.id = de.nozzle_id
     WHERE de.entry_date = $1 AND de.status = 'approved'`,
    [date]
  );
  return rows[0];
}

/** Shift-wise breakdown (Shift 1 / 2 / 3 rows). */
async function shiftWise(date) {
  const { rows } = await db.query(
    `SELECT s.id AS shift_id, s.name AS shift_name,
       COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type = 'petrol'), 0) AS petrol_liters,
       COALESCE(SUM(de.sales_liters) FILTER (WHERE n.fuel_type = 'diesel'), 0) AS diesel_liters,
       COALESCE(SUM(de.cash_amount), 0) AS total_cash,
       COALESCE(SUM(de.upi_amount), 0) AS total_upi,
       COALESCE(SUM(de.credit_amount), 0) AS total_credit,
       COALESCE(SUM(de.sales_value), 0) AS total_sales,
       COALESCE(SUM(de.expense_amount), 0) AS total_expenses,
       COALESCE(SUM(de.difference), 0) AS total_difference
     FROM shifts s
     LEFT JOIN daily_entries de ON de.shift_id = s.id AND de.entry_date = $1 AND de.status = 'approved'
     LEFT JOIN nozzles n ON n.id = de.nozzle_id
     GROUP BY s.id, s.name, s.sequence
     ORDER BY s.sequence`,
    [date]
  );
  return rows;
}

async function operatorWise(date) {
  const { rows } = await db.query(
    `SELECT u.id AS operator_id, u.name AS operator_name,
       COALESCE(SUM(de.sales_liters), 0) AS total_liters,
       COALESCE(SUM(de.sales_value), 0) AS total_sales,
       COALESCE(SUM(de.cash_amount), 0) AS total_cash,
       COALESCE(SUM(de.upi_amount), 0) AS total_upi,
       COALESCE(SUM(de.credit_amount), 0) AS total_credit,
       COALESCE(SUM(de.expense_amount), 0) AS total_expenses,
       COALESCE(SUM(de.difference), 0) AS total_difference,
       COUNT(de.id) AS entries_count
     FROM daily_entries de
     JOIN users u ON u.id = de.operator_id
     WHERE de.entry_date = $1 AND de.status = 'approved'
     GROUP BY u.id, u.name
     ORDER BY u.name`,
    [date]
  );
  return rows;
}

async function nozzleWise(date) {
  const { rows } = await db.query(
    `SELECT n.id AS nozzle_id, n.nozzle_number, n.fuel_type,
       COALESCE(SUM(de.sales_liters), 0) AS total_liters,
       COALESCE(SUM(de.sales_value), 0) AS total_sales,
       COALESCE(SUM(de.testing_liters), 0) AS total_testing
     FROM daily_entries de
     JOIN nozzles n ON n.id = de.nozzle_id
     WHERE de.entry_date = $1 AND de.status = 'approved'
     GROUP BY n.id, n.nozzle_number, n.fuel_type
     ORDER BY n.nozzle_number`,
    [date]
  );
  return rows;
}

module.exports = { daySummary, shiftWise, operatorWise, nozzleWise };
