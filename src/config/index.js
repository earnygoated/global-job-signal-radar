function readNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? value : fallback;
}

const config = {
  appName: process.env.APP_NAME || "Global Job Signal Radar",
  host: process.env.HOST || "0.0.0.0",
  port: readNumber("PORT", 3000),
  cacheTtlMs: readNumber("CACHE_TTL_MS", 15 * 60 * 1000),
  rateLimitWindowMs: readNumber("RATE_LIMIT_WINDOW_MS", 60 * 1000),
  rateLimitMaxRequests: readNumber("RATE_LIMIT_MAX_REQUESTS", 60),
  defaultDaysBack: readNumber("DEFAULT_DAYS_BACK", 7),
  maxResults: readNumber("MAX_RESULTS", 50)
};

module.exports = { config };
