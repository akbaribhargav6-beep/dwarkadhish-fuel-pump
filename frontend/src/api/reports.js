import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

export const REPORT_TYPE_LABELS = {
  daily: 'Daily Report',
  shift: 'Shift Report',
  nozzle: 'Nozzle Report',
  'fuel-sales': 'Fuel Sales',
  employee: 'Employee Report',
  attendance: 'Attendance',
  salary: 'Salary',
  credit: 'Credit Report',
  'customer-ledger': 'Customer Ledger',
  inventory: 'Inventory Report',
  'fuel-stock': 'Fuel Stock Report',
  tank: 'Tank Report',
  cash: 'Cash Report',
  upi: 'UPI Report',
  difference: 'Difference Report',
  testing: 'Testing Report',
  'operator-performance': 'Operator Performance',
  monthly: 'Monthly Report',
  yearly: 'Yearly Report',
  expenses: 'Expense Report',
};

export function useReport(type, filters, enabled = true) {
  return useQuery({
    queryKey: ['reports', type, filters],
    queryFn: () => apiClient.get(`/reports/${type}`, { params: filters }).then((r) => r.data),
    enabled: enabled && !!type,
  });
}

/** 24-Hour Consolidated Report — combines all 3 shifts into one summary for the given filters. */
export function useConsolidatedSummary(filters) {
  return useQuery({
    queryKey: ['reports', 'consolidated', 'summary', filters],
    queryFn: () => apiClient.get('/reports/consolidated/summary', { params: filters }).then((r) => r.data),
  });
}
