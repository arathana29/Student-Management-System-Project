require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool, connectDatabase } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const { createRateLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '');
}

function isProductionRuntime() {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
}

function buildCorsOptions() {
  const rawOrigin = (process.env.CORS_ORIGIN || '').trim();
  const parsedOrigins = rawOrigin
    .split(',')
    .map(normalizeOrigin)
    .filter((origin) => origin && origin !== '*');

  const isProd = isProductionRuntime();

  const allowedOrigins = new Set(
    parsedOrigins.length > 0
      ? parsedOrigins
      : isProd
        ? []
        : LOCAL_DEV_ORIGINS
  );

  return {
    origin(origin, callback) {
      // Non-browser requests (health probes, curl, server-to-server) have no Origin header
      if (!origin) {
        return callback(null, true);
      }

      const normalized = normalizeOrigin(origin);
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }

      const corsError = new Error('Cross-origin request blocked by CORS policy');
      corsError.statusCode = 403;
      return callback(corsError);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    optionsSuccessStatus: 204,
  };
}

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(cors(buildCorsOptions()));
app.use(express.json({ limit: '16kb' }));

const apiRateLimiter = createRateLimiter();

// Root API status endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Student Management REST API is running',
    endpoints: {
      health: '/api/health',
      students: '/api/students',
      stats: '/api/students/stats',
    },
  });
});

// Database connectivity health endpoint
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      success: true,
      status: 'healthy',
      database: 'connected',
    });
  } catch {
    return res.status(503).json({
      success: false,
      status: 'unhealthy',
      database: 'disconnected',
    });
  }
});

// Student CRUD routes (with lightweight rate limiting for public demo safety)
app.use('/api/students', apiRateLimiter, studentRoutes);

// 404 and centralized error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch {
    console.error(
      'Server startup aborted. Verify that PostgreSQL is running and .env settings are valid.'
    );
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.buildCorsOptions = buildCorsOptions;
