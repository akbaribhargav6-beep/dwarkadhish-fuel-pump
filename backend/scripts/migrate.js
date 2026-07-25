/* Creates the target database (if missing) and applies database/schema.sql. */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const env = require('../src/config/env');

async function ensureDatabaseExists() {
  const adminClient = new Client({
    host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password, database: 'postgres',
  });
  await adminClient.connect();
  try {
    const { rows } = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [env.db.database]);
    if (rows.length === 0) {
      console.log(`Creating database "${env.db.database}"...`);
      await adminClient.query(`CREATE DATABASE "${env.db.database}"`);
    } else {
      console.log(`Database "${env.db.database}" already exists.`);
    }
  } finally {
    await adminClient.end();
  }
}

async function applySchema() {
  const client = new Client({
    host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password, database: env.db.database,
  });
  await client.connect();
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf8');
    console.log('Applying schema.sql...');
    await client.query(sql);
    console.log('Schema applied successfully.');
  } finally {
    await client.end();
  }
}

(async () => {
  try {
    await ensureDatabaseExists();
    await applySchema();
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
})();
