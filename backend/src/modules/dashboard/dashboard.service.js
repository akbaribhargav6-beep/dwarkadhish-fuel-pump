const db = require('../../config/db');

async function adminDashboard(date) {
  const [sales, rates, nozzleStatus, tanks, inventoryAlerts, outstanding, pendingEntries, attendance, recentLogs, shiftStatus] = await Promise.all([
    db.query(
      `SELECT
         COALESCE(SUM(sales_value),0) AS today_sales,
         COALESCE(SUM(sales_liters) FILTER (WHERE n.fuel_type='petrol'),0) AS petrol_liters,
         COALESCE(SUM(sales_liters) FILTER (WHERE n.fuel_type='diesel'),0) AS diesel_liters,
         COALESCE(SUM(cash_amount),0) AS cash_collection,
         COALESCE(SUM(upi_amount),0) AS upi_collection,
         COALESCE(SUM(credit_amount),0) AS credit_collection
       FROM daily_entries de JOIN nozzles n ON n.id = de.nozzle_id
       WHERE de.entry_date = $1 AND de.status = 'approved'`,
      [date]
    ),
    db.query(`SELECT DISTINCT ON (fuel_type) fuel_type, rate FROM fuel_rates ORDER BY fuel_type, effective_from DESC`),
    db.query(`SELECT status, COUNT(*) AS count FROM nozzles GROUP BY status`),
    db.query(`SELECT id, name, fuel_type, capacity, current_stock, low_stock_threshold FROM tanks ORDER BY name`),
    db.query(`SELECT id, name, category, stock_qty, low_stock_threshold FROM inventory_items WHERE stock_qty <= low_stock_threshold`),
    db.query(`SELECT COALESCE(SUM(outstanding_balance),0) AS total_outstanding, COUNT(*) FILTER (WHERE outstanding_balance > 0) AS customers_with_balance FROM customers`),
    db.query(`SELECT COUNT(*) AS count FROM daily_entries WHERE status = 'pending'`),
    db.query(
      `SELECT u.id, u.name, a.login_time, a.shift_id, s.name AS shift_name
       FROM attendance a JOIN users u ON u.id = a.employee_id LEFT JOIN shifts s ON s.id = a.shift_id
       WHERE a.date = $1 AND a.logout_time IS NULL`,
      [date]
    ),
    db.query(
      `SELECT sl.id, sl.action, sl.module, sl.description, sl.created_at, u.name AS user_name
       FROM system_logs sl LEFT JOIN users u ON u.id = sl.user_id
       ORDER BY sl.created_at DESC LIMIT 15`
    ),
    db.query(`SELECT id, name, start_time, end_time, sequence FROM shifts ORDER BY sequence`),
  ]);

  const nowTime = new Date().toTimeString().slice(0, 8);
  const shifts = shiftStatus.rows.map((s) => {
    const overnight = s.end_time < s.start_time;
    const isCurrent = overnight ? (nowTime >= s.start_time || nowTime < s.end_time) : (nowTime >= s.start_time && nowTime < s.end_time);
    return { ...s, computedStatus: isCurrent ? 'current' : (nowTime < s.start_time ? 'upcoming' : 'completed') };
  });

  return {
    sales: sales.rows[0],
    rates: rates.rows,
    nozzleStatus: nozzleStatus.rows,
    tanks: tanks.rows,
    inventoryAlerts: inventoryAlerts.rows,
    outstandingCredit: outstanding.rows[0],
    pendingDailyEntries: Number(pendingEntries.rows[0].count),
    operatorsOnDuty: attendance.rows,
    recentActivities: recentLogs.rows,
    shifts,
  };
}

async function operatorDashboard(operatorId, date) {
  const [sales, nozzles, rates, myShift] = await Promise.all([
    db.query(
      `SELECT
         COALESCE(SUM(sales_value),0) AS today_sales,
         COALESCE(SUM(cash_amount),0) AS cash,
         COALESCE(SUM(upi_amount),0) AS upi,
         COALESCE(SUM(credit_amount),0) AS credit
       FROM daily_entries WHERE operator_id = $1 AND entry_date = $2`,
      [operatorId, date]
    ),
    db.query(`SELECT id, nozzle_number, fuel_type, status FROM nozzles WHERE assigned_operator_id = $1`, [operatorId]),
    db.query(`SELECT DISTINCT ON (fuel_type) fuel_type, rate FROM fuel_rates ORDER BY fuel_type, effective_from DESC`),
    db.query(
      `SELECT s.id AS shift_id, s.name, s.start_time, s.end_time
       FROM users u JOIN shifts s ON s.id = u.default_shift_id WHERE u.id = $1`,
      [operatorId]
    ),
  ]);

  return {
    sales: sales.rows[0],
    myNozzles: nozzles.rows,
    rates: rates.rows,
    assignedShift: myShift.rows[0] || null,
  };
}

module.exports = { adminDashboard, operatorDashboard };
