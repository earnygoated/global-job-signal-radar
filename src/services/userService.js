const { db } = require("../db/client");
const { generateId, hashPassword, verifyPassword } = require("../lib/auth");

const PLAN_RULES = {
  starter: { name: "Starter", credits: 10, cycle: "day", price: 0 },
  pro: { name: "Pro", credits: 200, cycle: "month", price: 19 },
  agency: { name: "Agency", credits: 1000, cycle: "month", price: 49 }
};

function nowIso() {
  return new Date().toISOString();
}

function nextReset(planType) {
  const rule = PLAN_RULES[planType] || PLAN_RULES.starter;
  const date = new Date();
  if (rule.cycle === "day") {
    date.setUTCDate(date.getUTCDate() + 1);
  } else {
    date.setUTCMonth(date.getUTCMonth() + 1);
  }
  return date.toISOString();
}

function sanitizeUser(row) {
  if (!row) {
    return null;
  }

  return {
    userId: row.user_id,
    email: row.email,
    planType: row.plan_type,
    leadCredits: row.lead_credits,
    creditResetAt: row.credit_reset_at,
    createdAt: row.created_at
  };
}

function getUserByEmail(email) {
  return db.prepare("SELECT * FROM users WHERE email = ?").get(String(email).toLowerCase());
}

function getUserById(userId) {
  return db.prepare("SELECT * FROM users WHERE user_id = ?").get(userId);
}

function createUser({ email, password }) {
  const existing = getUserByEmail(email);
  if (existing) {
    throw new Error("An account with that email already exists.");
  }

  const user = {
    user_id: generateId("usr"),
    email: String(email).trim().toLowerCase(),
    password_hash: hashPassword(password),
    plan_type: "starter",
    lead_credits: PLAN_RULES.starter.credits,
    credit_reset_at: nextReset("starter"),
    created_at: nowIso()
  };

  db.prepare(`
    INSERT INTO users (user_id, email, password_hash, plan_type, lead_credits, credit_reset_at, created_at)
    VALUES (@user_id, @email, @password_hash, @plan_type, @lead_credits, @credit_reset_at, @created_at)
  `).run(user);

  const timestamp = nowIso();
  db.prepare(`
    INSERT INTO subscriptions (subscription_id, user_id, plan_type, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(generateId("sub"), user.user_id, "starter", "active", timestamp, timestamp);

  return sanitizeUser(user);
}

function authenticateUser({ email, password }) {
  const user = getUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new Error("Invalid email or password.");
  }

  refreshCreditsIfNeeded(user.user_id);
  return sanitizeUser(getUserById(user.user_id));
}

function refreshCreditsIfNeeded(userId) {
  const user = getUserById(userId);
  if (!user) {
    return null;
  }

  const resetAt = user.credit_reset_at ? new Date(user.credit_reset_at).getTime() : 0;
  if (resetAt && Date.now() < resetAt) {
    return sanitizeUser(user);
  }

  const rule = PLAN_RULES[user.plan_type] || PLAN_RULES.starter;
  db.prepare("UPDATE users SET lead_credits = ?, credit_reset_at = ? WHERE user_id = ?")
    .run(rule.credits, nextReset(user.plan_type), userId);
  return sanitizeUser(getUserById(userId));
}

function consumeCredits(userId, amount) {
  const user = refreshCreditsIfNeeded(userId);
  if (!user) {
    throw new Error("User not found.");
  }

  if (user.leadCredits < amount) {
    throw new Error("Not enough lead credits. Upgrade your plan to continue.");
  }

  db.prepare("UPDATE users SET lead_credits = lead_credits - ? WHERE user_id = ?").run(amount, userId);
  return sanitizeUser(getUserById(userId));
}

function createResetToken(email) {
  const user = getUserByEmail(email);
  if (!user) {
    return { success: true, message: "If the email exists, a reset token has been created." };
  }

  const token = generateId("reset");
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  db.prepare("UPDATE users SET reset_token = ?, reset_token_expires_at = ? WHERE user_id = ?")
    .run(token, expires, user.user_id);

  return { success: true, resetToken: token, expiresAt: expires };
}

function resetPassword({ token, password }) {
  const user = db.prepare("SELECT * FROM users WHERE reset_token = ?").get(token);
  if (!user) {
    throw new Error("Invalid reset token.");
  }

  if (!user.reset_token_expires_at || Date.now() > new Date(user.reset_token_expires_at).getTime()) {
    throw new Error("Reset token expired.");
  }

  db.prepare("UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires_at = NULL WHERE user_id = ?")
    .run(hashPassword(password), user.user_id);

  return { success: true };
}

function upgradePlan(userId, planType) {
  const rule = PLAN_RULES[planType];
  if (!rule) {
    throw new Error("Unknown plan.");
  }

  const now = nowIso();
  db.prepare("UPDATE users SET plan_type = ?, lead_credits = ?, credit_reset_at = ? WHERE user_id = ?")
    .run(planType, rule.credits, nextReset(planType), userId);

  const existing = db.prepare("SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").get(userId);
  if (existing) {
    db.prepare("UPDATE subscriptions SET plan_type = ?, status = ?, updated_at = ?, current_period_end = ? WHERE subscription_id = ?")
      .run(planType, "active", now, nextReset(planType), existing.subscription_id);
  } else {
    db.prepare(`INSERT INTO subscriptions (subscription_id, user_id, plan_type, status, current_period_end, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(generateId("sub"), userId, planType, "active", nextReset(planType), now, now);
  }

  return sanitizeUser(getUserById(userId));
}

function getPlanCatalog() {
  return PLAN_RULES;
}

module.exports = {
  PLAN_RULES,
  createUser,
  authenticateUser,
  getUserById,
  refreshCreditsIfNeeded,
  consumeCredits,
  createResetToken,
  resetPassword,
  upgradePlan,
  getPlanCatalog,
  sanitizeUser
};
