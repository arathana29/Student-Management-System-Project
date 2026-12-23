const { Pool, types } = require('pg');

// Return PostgreSQL DATE (OID 1082) as 'YYYY-MM-DD' string without timezone shifts
types.setTypeParser(1082, (value) => value);

function resolveSslConfig() {
  if (process.env.DB_SSL === 'false') {
    return undefined;
  }

  const databaseUrl = process.env.DATABASE_URL || '';
  const shouldUseSsl =
    process.env.DB_SSL === 'true' ||
    process.env.VERCEL === '1' ||
    /neon\.tech|sslmode=(require|verify-ca|verify-full)/i.test(databaseUrl);

  if (!shouldUseSsl) {
    return undefined;
  }

  return {
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  };
}

function buildPoolConfig() {
  const isServerless = process.env.VERCEL === '1';
  const parsedMax = Number(process.env.DB_POOL_MAX);
  const max = Number.isFinite(parsedMax) && parsedMax > 0
    ? parsedMax
    : isServerless
      ? 2
      : 10;

  const baseConfig = {
    ssl: resolveSslConfig(),
    max,
    idleTimeoutMillis: isServerless ? 10000 : 30000,
    connectionTimeoutMillis: 10000,
  };

  if (process.env.DATABASE_URL) {
    return {
      ...baseConfig,
      connectionString: process.env.DATABASE_URL,
    };
  }

  return {
    ...baseConfig,
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'student_management',
  };
}

function getOrCreatePool() {
  if (!globalThis.__studentMgmtPgPool) {
    const createdPool = new Pool(buildPoolConfig());
    createdPool.on('error', (err) => {
      console.error(
        `Unexpected PostgreSQL pool error (${err?.code || 'POOL_ERROR'})`
      );
    });
    globalThis.__studentMgmtPgPool = createdPool;
  }
  return globalThis.__studentMgmtPgPool;
}

const pool = getOrCreatePool();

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
    const targetDescription = process.env.DATABASE_URL
      ? 'configured DATABASE_URL PostgreSQL host'
      : `database "${process.env.DB_NAME || 'student_management'}" on ${process.env.DB_HOST || 'localhost'}:${Number(process.env.DB_PORT) || 5432}`;
    console.error(
      `PostgreSQL connection failed (${error.code || 'UNKNOWN_ERROR'}): Unable to connect to ${targetDescription}.`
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
  buildPoolConfig,
  resolveSslConfig,
};
