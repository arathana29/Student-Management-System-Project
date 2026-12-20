require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool, connectDatabase } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

function buildCorsOptions() {
  const rawOrigin = (process.env.CORS_ORIGIN || '').trim();
  if (!rawOrigin || rawOrigin === '*') {
    return { origin: true };
  }

  const allowedOrigins = rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error(`Origin ${origin} not allowed by CORS`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
  };
}

app.use(cors(buildCorsOptions()));
app.use(express.json());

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

// Student CRUD routes
app.use('/api/students', studentRoutes);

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
