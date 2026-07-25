const db = require('../../config/db');

async function get() {
  const { rows } = await db.query('SELECT * FROM company_settings WHERE id = 1');
  return rows[0];
}

async function update({ pumpName, gstNumber, address, receiptFooter, whatsappNumber, printerConfig, logoUrl, allowManagerRateChange }) {
  const { rows } = await db.query(
    `UPDATE company_settings SET
       pump_name = COALESCE($1, pump_name),
       gst_number = COALESCE($2, gst_number),
       address = COALESCE($3, address),
       receipt_footer = COALESCE($4, receipt_footer),
       whatsapp_number = COALESCE($5, whatsapp_number),
       printer_config = COALESCE($6, printer_config),
       logo_url = COALESCE($7, logo_url),
       allow_manager_rate_change = COALESCE($8, allow_manager_rate_change),
       updated_at = now()
     WHERE id = 1 RETURNING *`,
    [pumpName, gstNumber, address, receiptFooter, whatsappNumber, printerConfig ? JSON.stringify(printerConfig) : null, logoUrl,
      allowManagerRateChange ?? null]
  );
  return rows[0];
}

module.exports = { get, update };
