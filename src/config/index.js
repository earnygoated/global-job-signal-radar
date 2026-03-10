const path = require("path");

function readNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? value : fallback;
}

const config = {
  appName: process.env.APP_NAME || "Global Job Signal Radar",
  host: process.env.HOST || "0.0.0.0",
  port: readNumber("PORT", 3000),
  baseUrl: process.env.BASE_URL || "http://localhost:3000",
  dbPath: path.resolve(process.cwd(), process.env.DB_PATH || "./data/app.db"),
  sessionCookieName: process.env.SESSION_COOKIE_NAME || "gsr_session",
  sessionTtlMs: readNumber("SESSION_TTL_MS", 30 * 24 * 60 * 60 * 1000),
  cacheTtlMs: readNumber("CACHE_TTL_MS", 15 * 60 * 1000),
  rateLimitWindowMs: readNumber("RATE_LIMIT_WINDOW_MS", 60 * 1000),
  rateLimitMaxRequests: readNumber("RATE_LIMIT_MAX_REQUESTS", 60),
  defaultDaysBack: readNumber("DEFAULT_DAYS_BACK", 7),
  maxResults: readNumber("MAX_RESULTS", 50),
  autoCollectIntervalMs: readNumber("AUTO_COLLECT_INTERVAL_MS", 4 * 60 * 60 * 1000),
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  stripePricePro: process.env.STRIPE_PRICE_PRO || "price_pro_placeholder",
  stripePriceAgency: process.env.STRIPE_PRICE_AGENCY || "price_agency_placeholder"
};

module.exports = { config };
