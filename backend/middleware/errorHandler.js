const DB_CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  '28P01',
  '28000',
  '3D000',
  '57P01',
  '57P03',
]);

/**
 * Handles requests to undefined routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler.
 * Maps malformed JSON, PostgreSQL constraint errors, and DB outages to safe responses.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large (16KB maximum)',
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body',
    });
  }

  if (err && err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'Duplicate student_id or email already exists',
    });
  }

  if (err && err.code === '23502') {
    return res.status(400).json({
      success: false,
      message: 'Missing required database field',
    });
  }

  if (err && err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Invalid input format',
    });
  }

  if (err && err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Invalid reference value',
    });
  }

  if (err && err.statusCode === 403) {
    return res.status(403).json({
      success: false,
      message: err.message || 'Forbidden',
    });
  }

  if (err && DB_CONNECTION_ERROR_CODES.has(err.code)) {
    console.error(`Database error (${err.code})`);
    return res.status(500).json({
      success: false,
      message: 'Database connection error. Please try again later.',
    });
  }

  console.error(
    `Unexpected server error (${err?.code || err?.statusCode || 'INTERNAL'})`
  );
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
