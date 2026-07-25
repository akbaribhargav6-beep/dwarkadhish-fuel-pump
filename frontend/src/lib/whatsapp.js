/**
 * Opens a wa.me deep link with a prefilled message. This is a share-link, not
 * automated sending — there's no WhatsApp Business API credential configured,
 * so the operator/manager still taps Send inside WhatsApp themselves.
 */
export function shareOnWhatsApp(phoneNumber, message) {
  const digits = (phoneNumber || '').replace(/[^0-9]/g, '');
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildReceiptMessage({ pumpName, receiptNo, customerName, type, amount, balanceAfter, date }) {
  return [
    `*${pumpName}*`,
    `Receipt: ${receiptNo}`,
    `Date: ${date}`,
    `Customer: ${customerName}`,
    `Type: ${type === 'credit' ? 'Credit Given' : 'Payment Received'}`,
    `Amount: Rs. ${amount}`,
    `Balance: Rs. ${balanceAfter}`,
  ].join('\n');
}

export function buildLedgerMessage({ pumpName, customerName, outstandingBalance, date }) {
  return [
    `*${pumpName}*`,
    `Ledger statement for ${customerName}`,
    `Outstanding Balance: Rs. ${outstandingBalance}`,
    `As of ${date}`,
    '',
    '(PDF statement attached)',
  ].join('\n');
}

export function buildConsolidatedReportMessage({ pumpName, dateLabel, summary }) {
  return [
    `*${pumpName}*`,
    '24-Hour Consolidated Report',
    dateLabel,
    '',
    `Total Sales: Rs. ${summary.total_sales}`,
    `Expected Cash: Rs. ${summary.total_expected_cash}`,
    `Received Cash: Rs. ${summary.total_received_cash}`,
    `Difference: Rs. ${summary.total_difference}`,
    '',
    '(PDF report attached)',
  ].join('\n');
}

/** True only when the browser can actually attach a file to the native share sheet (incl. WhatsApp). */
export function canShareFiles(file) {
  return typeof navigator.share === 'function'
    && typeof navigator.canShare === 'function'
    && navigator.canShare({ files: [file] });
}

/**
 * Tries to hand the file straight to the OS share sheet (user picks WhatsApp,
 * file attaches automatically — the closest thing to "direct" WhatsApp sharing
 * a browser can do). Returns true if the share sheet was opened, false if the
 * browser doesn't support file sharing and the caller should fall back to
 * download + shareOnWhatsApp(). Throws only if the user cancels (ignored by caller).
 */
export async function shareFile(file, { title, text } = {}) {
  if (!canShareFiles(file)) return false;
  await navigator.share({ files: [file], title, text });
  return true;
}
