const { createHash } = require("crypto");

class QueryCache {
  constructor(ttlMs) {
    this.ttlMs = ttlMs;
    this.store = new Map();
  }

  createKey(input) {
    return createHash("sha1").update(JSON.stringify(input)).digest("hex");
  }

  get(input) {
    const key = this.createKey(input);
    const entry = this.store.get(key);
    if (!entry || Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  set(input, value) {
    this.store.set(this.createKey(input), {
      value,
      expiresAt: Date.now() + this.ttlMs
    });
  }
}

module.exports = { QueryCache };
