const DEFAULT_WINDOW_MS = 60 * 1000;
const MAX_TRACKED_KEYS = 5000;

function extractClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim() !== '') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * Creates a lightweight in-memory rate-limiting middleware for public demo protection.
 * Note: In serverless environments, counters apply per warm function instance.
 */
function createRateLimiter({
  windowMs = DEFAULT_WINDOW_MS,
  readMax = 120,
  writeMax = 30,
  skip = () =>
    process.env.RATE_LIMIT_ENABLED === 'false' ||
    process.env.NODE_ENV === 'test' ||
    Boolean(process.env.NODE_TEST_CONTEXT),
} = {}) {
  const buckets = new Map();

  return function rateLimiter(req, res, next) {
    if (skip(req)) {
      return next();
    }

    const now = Date.now();
    const method = (req.method || 'GET').toUpperCase();
    const isWrite = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
    const limit = isWrite ? writeMax : readMax;
    const key = `${extractClientIp(req)}:${isWrite ? 'write' : 'read'}`;

    if (buckets.size >= MAX_TRACKED_KEYS) {
      for (const [entryKey, entry] of buckets.entries()) {
        if (entry.resetAt <= now) {
          buckets.delete(entryKey);
        }
      }
      if (buckets.size >= MAX_TRACKED_KEYS) {
        buckets.clear();
      }
    }

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    const remaining = Math.max(0, limit - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > limit) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((bucket.resetAt - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please wait a moment and try again.',
      });
    }

    return next();
  };
}

module.exports = {
  createRateLimiter,
  extractClientIp,
};
