import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/** columns: [{ key, header }]; rows: array of plain objects */
export function exportToCsv(filename, columns, rows) {
  const header = columns.map((c) => `"${c.header}"`).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => `"${String(row[c.key] ?? '').replace(/"/g, '""')}"`).join(',')
  );
  const csv = [header, ...lines].join('\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

export function exportToExcel(filename, columns, rows) {
  const data = rows.map((row) => {
    const obj = {};
    columns.forEach((c) => { obj[c.header] = row[c.key]; });
    return obj;
  });
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToPdf(filename, title, columns, rows) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(14);
  doc.text(title, 14, 16);
  autoTable(doc, {
    startY: 22,
    head: [columns.map((c) => c.header)],
    body: rows.map((row) => columns.map((c) => String(row[c.key] ?? ''))),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [23, 92, 211] },
  });
  doc.save(`${filename}.pdf`);
}

/** Small single-transaction receipt PDF (credit/payment). Returns the jsPDF doc (caller can .save() or .output()). */
export function buildReceiptPdf({ pumpName, address, gstNumber, receiptNo, date, customerName, vehicleNumber, type, amount, balanceAfter, footer }) {
  const doc = new jsPDF({ unit: 'mm', format: [80, 150] }); // thermal-ish narrow receipt
  let y = 10;
  doc.setFontSize(12);
  doc.text(pumpName, 40, y, { align: 'center' });
  y += 5;
  if (address) { doc.setFontSize(8); doc.text(address, 40, y, { align: 'center' }); y += 4; }
  if (gstNumber) { doc.setFontSize(8); doc.text(`GSTIN: ${gstNumber}`, 40, y, { align: 'center' }); y += 4; }
  y += 2;
  doc.setLineWidth(0.2);
  doc.line(5, y, 75, y);
  y += 5;
  doc.setFontSize(9);
  const rows = [
    ['Receipt No', receiptNo],
    ['Date', date],
    ['Customer', customerName],
    ...(vehicleNumber ? [['Vehicle', vehicleNumber]] : []),
    ['Type', type === 'credit' ? 'Credit Given' : 'Payment Received'],
    ['Amount', `Rs. ${amount}`],
    ['Balance', `Rs. ${balanceAfter}`],
  ];
  rows.forEach(([label, value]) => {
    doc.text(String(label), 5, y);
    doc.text(String(value), 75, y, { align: 'right' });
    y += 5;
  });
  y += 2;
  doc.line(5, y, 75, y);
  y += 5;
  if (footer) { doc.setFontSize(7); doc.text(footer, 40, y, { align: 'center', maxWidth: 70 }); }
  return doc;
}

/**
 * Full customer statement — company header, customer/account summary, and the
 * complete transaction history with a running balance. Returns the jsPDF doc.
 */
export function buildLedgerPdf({ pumpName, address, gstNumber, footer, customer, transactions, generatedAt }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(16);
  doc.text(pumpName, pageWidth / 2, 16, { align: 'center' });
  doc.setFontSize(9);
  doc.setTextColor(100);
  if (address) doc.text(address, pageWidth / 2, 22, { align: 'center' });
  if (gstNumber) doc.text(`GSTIN: ${gstNumber}`, pageWidth / 2, 27, { align: 'center' });
  doc.setTextColor(0);

  doc.setFontSize(12);
  doc.text('Customer Ledger Statement', 14, 38);
  doc.setFontSize(9);
  const infoLeft = [
    ['Customer', customer.name],
    ['Customer Code', customer.customer_code],
    ['Mobile', customer.mobile],
  ];
  const infoRight = [
    ['Vehicle No.', customer.vehicle_number || '-'],
    ['Credit Limit', `Rs. ${customer.credit_limit}`],
    ['Outstanding Balance', `Rs. ${customer.outstanding_balance}`],
  ];
  let y = 45;
  infoLeft.forEach(([label, value], i) => {
    doc.text(`${label}:`, 14, y + i * 5);
    doc.text(String(value ?? '-'), 45, y + i * 5);
  });
  infoRight.forEach(([label, value], i) => {
    doc.text(`${label}:`, 115, y + i * 5);
    doc.text(String(value ?? '-'), 155, y + i * 5);
  });
  y += infoLeft.length * 5 + 4;

  autoTable(doc, {
    startY: y,
    head: [['Date', 'Receipt No', 'Type', 'Amount (Rs.)', 'Balance After (Rs.)', 'Remarks']],
    body: transactions.map((t) => [
      new Date(t.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      t.receipt_no,
      t.type === 'credit' ? 'Credit Given' : 'Payment Received',
      Number(t.amount).toFixed(2),
      Number(t.balance_after).toFixed(2),
      t.remarks || '-',
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [23, 92, 211] },
    columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
  });

  const finalY = doc.lastAutoTable.finalY || y;
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text(`Generated on ${generatedAt}`, 14, finalY + 8);
  if (footer) doc.text(footer, pageWidth / 2, finalY + 14, { align: 'center', maxWidth: pageWidth - 28 });

  return doc;
}

/**
 * 24-Hour Consolidated Report — company header, the combined (all-3-shifts) summary,
 * and the full per-entry detail table. Returns the jsPDF doc.
 */
export function buildConsolidatedReportPdf({ pumpName, address, gstNumber, footer, dateLabel, summary, entries, generatedAt }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(16);
  doc.text(pumpName, pageWidth / 2, 14, { align: 'center' });
  doc.setFontSize(9);
  doc.setTextColor(100);
  if (address) doc.text(address, pageWidth / 2, 19, { align: 'center' });
  if (gstNumber) doc.text(`GSTIN: ${gstNumber}`, pageWidth / 2, 24, { align: 'center' });
  doc.setTextColor(0);

  doc.setFontSize(13);
  doc.text('24-Hour Consolidated Report', 14, 34);
  doc.setFontSize(9);
  doc.text(dateLabel, 14, 40);

  const summaryPairs = [
    ['Petrol Sales', `Rs. ${summary.petrol_sales_value} (${summary.petrol_liters} L)`],
    ['Diesel Sales', `Rs. ${summary.diesel_sales_value} (${summary.diesel_liters} L)`],
    ['Oil & Lubricant / Inventory Sales', `Rs. ${summary.total_inventory_sales}`],
    ['Total Sales', `Rs. ${summary.total_sales}`],
    ['UPI Collection', `Rs. ${summary.total_upi}`],
    ['Credit Given', `Rs. ${summary.total_credit}`],
    ['Expenses', `Rs. ${summary.total_expenses}`],
    ['Expected Cash', `Rs. ${summary.total_expected_cash}`],
    ['Received Cash (Reconciliation)', `Rs. ${summary.total_received_cash}`],
    ['Difference', `Rs. ${summary.total_difference}`],
  ];
  let y = 47;
  const colWidth = (pageWidth - 28) / 2;
  summaryPairs.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 14 + col * colWidth;
    doc.setFontSize(8.5);
    doc.text(`${label}:`, x, y + row * 5.5);
    doc.text(String(value), x + colWidth - 4, y + row * 5.5, { align: 'right' });
  });
  y += Math.ceil(summaryPairs.length / 2) * 5.5 + 4;

  autoTable(doc, {
    startY: y,
    head: [['Date', 'Shift', 'Nozzle', 'Fuel', 'Operator', 'Opening', 'Closing', 'Testing', 'Rate', 'Liters',
      'Fuel Sales', 'Inventory', 'UPI', 'Credit', 'Expenses', 'Expected Cash', 'Received', 'Diff', 'Status']],
    body: entries.map((e) => [
      e.entry_date, e.shift_name, e.nozzle_number, e.fuel_type, e.operator_name,
      e.opening_meter, e.closing_meter, e.testing_liters, e.fuel_rate, e.sales_liters,
      e.sales_value, e.inventory_value, e.upi_amount, e.credit_amount, e.expense_amount,
      e.cash_amount, e.received_cash, e.difference, e.status,
    ]),
    styles: { fontSize: 6.5 },
    headStyles: { fillColor: [23, 92, 211] },
  });

  const finalY = doc.lastAutoTable.finalY || y;
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text(`Generated on ${generatedAt}`, 14, finalY + 8);
  if (footer) doc.text(footer, pageWidth / 2, finalY + 14, { align: 'center', maxWidth: pageWidth - 28 });

  return doc;
}

/** jsPDF doc -> File, for the Web Share API (lets a real PDF attach to WhatsApp's native share sheet). */
export function pdfToFile(doc, filename) {
  const blob = doc.output('blob');
  return new File([blob], filename, { type: 'application/pdf' });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
