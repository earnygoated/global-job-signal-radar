const { db } = require("../db/client");
const { generateId } = require("../lib/auth");
const { config } = require("../config");
const { getUserById } = require("./userService");

function createSession(userId) {
  const sessionId = generateId("sess");
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + config.sessionTtlMs).toISOString();
  db.prepare("INSERT INTO sessions (session_id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .run(sessionId, userId, expiresAt, now);
  return { sessionId, expiresAt };
}

function getSession(sessionId) {
  const row = db.prepare("SELECT * FROM sessions WHERE session_id = ?").get(sessionId);
  if (!row) {
    return null;
  }

  if (Date.now() > new Date(row.expires_at).getTime()) {
    db.prepare("DELETE FROM sessions WHERE session_id = ?").run(sessionId);
    return null;
  }

  return row;
}

function getCurrentUser(sessionId) {
  const session = getSession(sessionId);
  if (!session) {
    return null;
  }

  return getUserById(session.user_id);
}

function destroySession(sessionId) {
  db.prepare("DELETE FROM sessions WHERE session_id = ?").run(sessionId);
}

module.exports = { createSession, getSession, getCurrentUser, destroySession };
