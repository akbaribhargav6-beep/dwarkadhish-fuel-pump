/* Applies database/seed.sql to the target database. Safe to skip if already seeded (will error on duplicate keys). */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const env = require('../src/config/env');

(async () => {
  const client = new Client({
    host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password, database: env.db.database,
  });
  await client.connect();
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../../database/seed.sql'), 'utf8');
    console.log('Applying seed.sql...');
    await client.query(sql);
    console.log('Seed data applied successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
})();
