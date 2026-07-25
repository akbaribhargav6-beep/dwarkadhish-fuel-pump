// Mirrors backend/src/utils/calculations.js — used for live preview in the
// Daily Entry form only. The server recomputes and is the source of truth.
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export function computeDailyEntry({ openingMeter, closingMeter, testingLiters, fuelRate, upiAmount, creditAmount, inventoryValue, expenseAmount, receivedCash }) {
  const salesLiters = round2(Number(closingMeter || 0) - Number(openingMeter || 0) - Number(testingLiters || 0));
  const salesValue = round2(salesLiters * Number(fuelRate || 0));
  // Expected Cash = fuel sales + inventory sales (oils, lubricants, coolants, etc.) - UPI - Credit - shift expenses.
  const cashAmount = round2(
    salesValue + Number(inventoryValue || 0) - Number(upiAmount || 0) - Number(creditAmount || 0) - Number(expenseAmount || 0)
  );
  const difference = round2(Number(receivedCash || 0) - cashAmount);
  return { salesLiters, salesValue, cashAmount, difference };
}

export function denominationTotal(d = {}) {
  const notes = [
    [500, d.note_500], [200, d.note_200], [100, d.note_100], [50, d.note_50],
    [20, d.note_20], [10, d.note_10], [5, d.note_5], [2, d.note_2], [1, d.note_1],
  ];
  return round2(notes.reduce((sum, [value, count]) => sum + value * Number(count || 0), 0));
}

export { round2 };
