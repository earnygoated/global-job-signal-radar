function parseJsonSafely(value, fallback = {}) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function buildRequestUrl(req) {
  return new URL(req.url, `http://${req.headers.host || "localhost"}`);
}

module.exports = { parseJsonSafely, buildRequestUrl };
