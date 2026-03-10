const { randomBytes, scryptSync, timingSafeEqual } = require("crypto");

function generateId(prefix) {
  return `${prefix}_${randomBytes(12).toString("hex")}`;
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHash] = String(storedHash || "").split(":");
  if (!salt || !originalHash) {
    return false;
  }

  const comparison = scryptSync(password, salt, 64);
  const original = Buffer.from(originalHash, "hex");
  return original.length === comparison.length && timingSafeEqual(original, comparison);
}

function buildSessionCookie(name, value, ttlMs) {
  const maxAge = Math.floor(ttlMs / 1000);
  return `${name}=${value}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearSessionCookie(name) {
  return `${name}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

module.exports = {
  generateId,
  hashPassword,
  verifyPassword,
  buildSessionCookie,
  clearSessionCookie
};
