require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { pool, connectDatabase } = require('../config/db');

async function initializeDatabase() {
  const shouldSeed = process.argv.includes('--seed');
  const schemaPath = path.join(__dirname, 'schema.sql');
  const seedPath = path.join(__dirname, 'seed.sql');

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = shouldSeed ? fs.readFileSync(seedPath, 'utf8') : null;

  await connectDatabase();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(schemaSql);
    console.log('Database schema verified/initialized successfully.');

    if (seedSql) {
      await client.query(seedSql);
      console.log('Fictional demo seed data applied safely (existing records preserved).');
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(
      `Database initialization failed (${error.code || 'INIT_ERROR'}): ${error.message || 'Unknown error'}`
    );
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

initializeDatabase();
