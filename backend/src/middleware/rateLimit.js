import { AppError } from "./errors.js";

export function createRateLimiter({
  windowMs = 900000,
  max = 10,
  maxTrackedKeys = 5000,
  nowFn = () => Date.now(),
  keyGenerator = (request) =>
    request.ip || request.socket?.remoteAddress || "unknown",
} = {}) {
  const buckets = new Map();

  function pruneExpired(now) {
    for (const [key, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }

  return function rateLimitMiddleware(request, response, next) {
    const now = nowFn();
    const key = String(keyGenerator(request) || "unknown");

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (buckets.size >= maxTrackedKeys) {
        pruneExpired(now);
      }
      if (buckets.size >= maxTrackedKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
      bucket = {
        count: 0,
        resetAt: now + windowMs,
      };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    const resetEpochSeconds = Math.ceil(bucket.resetAt / 1000);

    response.setHeader("RateLimit-Limit", String(max));
    response.setHeader("RateLimit-Remaining", String(remaining));
    response.setHeader("RateLimit-Reset", String(resetEpochSeconds));

    if (bucket.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      response.setHeader("Retry-After", String(retryAfterSeconds));
      next(
        new AppError({
          statusCode: 429,
          code: "RATE_LIMITED",
          message: "Too many requests. Please try again later.",
        })
      );
      return;
    }

    next();
  };
}
