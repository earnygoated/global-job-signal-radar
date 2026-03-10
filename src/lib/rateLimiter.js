class RateLimiter {
  constructor(limit, windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.buckets = new Map();
  }

  consume(key) {
    const now = Date.now();
    const current = this.buckets.get(key) || { count: 0, resetAt: now + this.windowMs };

    if (now > current.resetAt) {
      current.count = 0;
      current.resetAt = now + this.windowMs;
    }

    current.count += 1;
    this.buckets.set(key, current);

    return {
      allowed: current.count <= this.limit,
      remaining: Math.max(0, this.limit - current.count),
      resetAt: current.resetAt
    };
  }
}

module.exports = { RateLimiter };
