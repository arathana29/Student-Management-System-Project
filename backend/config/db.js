const { Pool, types } = require('pg');

// Return PostgreSQL DATE (OID 1082) as 'YYYY-MM-DD' string without timezone shifts
types.setTypeParser(1082, (value) => value);

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.DB_SSL === 'true'
          ? { rejectUnauthorized: false }
          : undefined,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'student_management',
      ssl:
        process.env.DB_SSL === 'true'
          ? { rejectUnauthorized: false }
          : undefined,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };

const pool = new Pool(poolConfig);

/**
 * Verifies PostgreSQL connectivity at server startup without exposing credentials.
 */
async function connectDatabase() {
  let client;
  try {
    client = await pool.connect();
    await client.query('SELECT 1');
    console.log('PostgreSQL database connected successfully');
  } catch (error) {
    console.error(
      `PostgreSQL connection failed (${error.code || 'UNKNOWN_ERROR'}): Unable to connect to database "${process.env.DB_NAME || 'student_management'}" on ${process.env.DB_HOST || 'localhost'}:${Number(process.env.DB_PORT) || 5432}.`
    );
    throw error;
  } finally {
    if (client) {
      client.release();
    }
  }
}

module.exports = {
  pool,
  connectDatabase,
};
