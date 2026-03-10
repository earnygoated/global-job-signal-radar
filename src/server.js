const http = require("http");
const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("./config/loadEnv");

loadEnvFile();

const { runDiscovery, generateOutreachMessage } = require("./engine/discoveryEngine");
const { toCsv } = require("./lib/exporters");
const { RateLimiter } = require("./lib/rateLimiter");
const { buildRequestUrl } = require("./lib/http");
const { config } = require("./config");

const publicDir = path.join(__dirname, "..", "public");
const limiter = new RateLimiter(config.rateLimitMaxRequests, config.rateLimitWindowMs);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  res.end(JSON.stringify(payload, null, 2));
}

function collectJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 2000000) {
        reject(new Error("Request body too large."));
      }
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function applyRateLimit(req, res) {
  const key = req.socket.remoteAddress || "anonymous";
  const result = limiter.consume(key);
  res.setHeader("X-RateLimit-Remaining", String(result.remaining));
  res.setHeader("X-RateLimit-Reset", String(result.resetAt));

  if (!result.allowed) {
    sendJson(res, 429, { error: "Too many requests. Please try again shortly." });
    return false;
  }

  return true;
}

function buildSearchPayload(url) {
  return {
    location: url.searchParams.get("location"),
    includeJobs: url.searchParams.get("includeJobs") !== "false",
    includeGigs: url.searchParams.get("includeGigs") !== "false",
    daysBack: Number(url.searchParams.get("daysBack") || config.defaultDaysBack),
    mode: url.searchParams.get("mode") || "auto",
    limit: Number(url.searchParams.get("limit") || config.maxResults)
  };
}

async function handleSearch(req, res, url) {
  const payload = req.method === "GET" ? buildSearchPayload(url) : await collectJsonBody(req);
  const result = await runDiscovery(payload);
  sendJson(res, 200, result);
}

async function handleExport(req, res, url) {
  const payload = req.method === "GET" ? buildSearchPayload(url) : await collectJsonBody(req);
  const format = url.searchParams.get("format") || payload.format || "csv";
  const result = await runDiscovery(payload);

  if (format === "json") {
    sendJson(res, 200, result, {
      "Content-Disposition": 'attachment; filename="opportunities.json"'
    });
    return;
  }

  const csv = toCsv(result.results);
  res.writeHead(200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="opportunities.csv"'
  });
  res.end(csv);
}

async function handleOutreach(req, res) {
  const payload = await collectJsonBody(req);
  const message = generateOutreachMessage(payload);
  sendJson(res, 200, message);
}

function serveStatic(req, res) {
  const safePath = req.url === "/" ? "/index.html" : req.url;
  const filePath = path.join(publicDir, path.normalize(safePath));

  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    res.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  if (!applyRateLimit(req, res)) {
    return;
  }

  const url = buildRequestUrl(req);

  try {
    if (url.pathname === "/search" || url.pathname === "/api/search") {
      await handleSearch(req, res, url);
      return;
    }

    if (url.pathname === "/export" || url.pathname === "/api/export") {
      await handleExport(req, res, url);
      return;
    }

    if (url.pathname === "/outreach-message" || url.pathname === "/api/outreach-message") {
      await handleOutreach(req, res);
      return;
    }

    serveStatic(req, res);
  } catch (error) {
    sendJson(res, 400, { error: error.message || "Request failed." });
  }
});

server.listen(config.port, config.host, () => {
  console.log(`${config.appName} running on http://${config.host}:${config.port}`);
});
