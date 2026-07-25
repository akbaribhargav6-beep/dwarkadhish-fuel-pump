const db = require('../config/db');

/**
 * Fire-and-forget write to system_logs. Never blocks or fails the request.
 * Call from controllers after a mutating action succeeds:
 *   await writeLog(req, { action: 'create', module: 'customers', description: `Created customer ${customer.name}` })
 */
async function writeLog(req, { action, module, description }) {
  try {
    await db.query(
      `INSERT INTO system_logs (user_id, action, module, description, ip_address)
       VALUES ($1, $2, $3, $4, $5)`,
      [req.user?.id || null, action, module, description || null, req.ip]
    );
  } catch (err) {
    console.error('Failed to write system log', err.message);
  }
}

module.exports = { writeLog };
