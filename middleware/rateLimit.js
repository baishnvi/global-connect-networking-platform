// Lightweight, dependency-free in-memory rate limiter.
// Suitable for a single Render instance; swap for a shared store (Redis) if
// the service is ever scaled horizontally.
const buckets = new Map();

const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 20, message } = {}) => {
  return (req, res, next) => {
    const now = Date.now();
    const key = `${req.ip || req.socket.remoteAddress || 'unknown'}:${req.baseUrl}${req.path}`;

    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        message: message || 'Too many attempts. Please try again later.',
        retryAfter,
      });
    }

    return next();
  };
};

// Periodically clear expired buckets so the map does not grow unbounded.
const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}, 10 * 60 * 1000);
if (cleanup.unref) cleanup.unref();

module.exports = createRateLimiter;
