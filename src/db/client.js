const { mkdirSync } = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { config } = require("../config");

const schema = `
CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  plan_type TEXT NOT NULL DEFAULT 'starter',
  lead_credits INTEGER NOT NULL DEFAULT 10,
  credit_reset_at TEXT,
  reset_token TEXT,
  reset_token_expires_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS searches (
  search_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  location TEXT NOT NULL,
  filters_json TEXT NOT NULL,
  leads_returned INTEGER NOT NULL DEFAULT 0,
  credits_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS leads (
  lead_id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  opportunity_type TEXT NOT NULL,
  budget TEXT,
  lead_score INTEGER NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  messaging_handle TEXT,
  company_website TEXT,
  contact_page_link TEXT,
  source_website TEXT,
  source_link TEXT,
  posting_date TEXT,
  language TEXT,
  description TEXT,
  discovered_from TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_leads (
  user_id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  saved_at TEXT NOT NULL,
  PRIMARY KEY (user_id, lead_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (lead_id) REFERENCES leads(lead_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  plan_type TEXT NOT NULL,
  status TEXT NOT NULL,
  current_period_end TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
`;

mkdirSync(path.dirname(config.dbPath), { recursive: true });
const db = new DatabaseSync(config.dbPath);
db.exec(schema);

module.exports = { db, schema };
