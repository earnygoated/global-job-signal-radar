const http = require("http");
const fs = require("fs");
const path = require("path");
const { loadEnvFile } = require("./config/loadEnv");

loadEnvFile();

const { config } = require("./config");
require("./db/client");

const { runDiscovery, generateOutreachMessage } = require("./engine/discoveryEngine");
const { toCsv } = require("./lib/exporters");
const { RateLimiter } = require("./lib/rateLimiter");
const { buildRequestUrl, parseCookies } = require("./lib/http");
const { buildSessionCookie, clearSessionCookie } = require("./lib/auth");
const { createUser, authenticateUser, createResetToken, resetPassword, refreshCreditsIfNeeded } = require("./services/userService");
const { createSession, getCurrentUser, destroySession } = require("./services/sessionService");
const { getUserLeads, getUserStats } = require("./services/leadStoreService");
const { createCheckoutSession, applyPlanUpgrade } = require("./services/billingService");
const { startCollector } = require("./services/collectorService");

const publicDir = path.join(__dirname, "..", "public");
const limiter = new RateLimiter(config.rateLimitMaxRequests, config.rateLimitWindowMs);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(res, statusCode, payload, headers = {}) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8", ...headers });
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
  const result = limiter.consume(req.socket.remoteAddress || "anonymous");
  res.setHeader("X-RateLimit-Remaining", String(result.remaining));
  res.setHeader("X-RateLimit-Reset", String(result.resetAt));
  if (!result.allowed) {
    sendJson(res, 429, { error: "Too many requests. Please try again shortly." });
    return false;
  }
  return true;
}

function getAuthUser(req) {
  const cookies = parseCookies(req);
  const current = getCurrentUser(cookies[config.sessionCookieName]);
  return current ? refreshCreditsIfNeeded(current.user_id) : null;
}

function requireUser(req, res) {
  const user = getAuthUser(req);
  if (!user) {
    sendJson(res, 401, { error: "Authentication required." });
    return null;
  }
  return user;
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

async function handleSignup(req, res) {
  const payload = await collectJsonBody(req);
  if (!payload.email || !payload.password) {
    throw new Error("Email and password are required.");
  }

  const user = createUser(payload);
  const session = createSession(user.userId);
  sendJson(res, 201, { user }, {
    "Set-Cookie": buildSessionCookie(config.sessionCookieName, session.sessionId, config.sessionTtlMs)
  });
}

async function handleLogin(req, res) {
  const payload = await collectJsonBody(req);
  const user = authenticateUser(payload);
  const session = createSession(user.userId);
  sendJson(res, 200, { user }, {
    "Set-Cookie": buildSessionCookie(config.sessionCookieName, session.sessionId, config.sessionTtlMs)
  });
}

async function handleLogout(req, res) {
  const cookies = parseCookies(req);
  if (cookies[config.sessionCookieName]) {
    destroySession(cookies[config.sessionCookieName]);
  }
  sendJson(res, 200, { success: true }, {
    "Set-Cookie": clearSessionCookie(config.sessionCookieName)
  });
}

async function handleResetRequest(req, res) {
  sendJson(res, 200, createResetToken((await collectJsonBody(req)).email || ""));
}

async function handleResetPassword(req, res) {
  sendJson(res, 200, resetPassword(await collectJsonBody(req)));
}

async function handleSearch(req, res, url) {
  const user = requireUser(req, res);
  if (!user) return;
  const payload = req.method === "GET" ? buildSearchPayload(url) : await collectJsonBody(req);
  const result = await runDiscovery(payload, { userId: user.userId });
  sendJson(res, 200, { ...result, account: getAuthUser(req) });
}

async function handleLeads(req, res) {
  const user = requireUser(req, res);
  if (!user) return;
  sendJson(res, 200, { leads: getUserLeads(user.userId), account: user, stats: getUserStats(user.userId) });
}

async function handleExport(req, res, url) {
  const user = requireUser(req, res);
  if (!user) return;
  const format = url.searchParams.get("format") || "csv";
  const rows = getUserLeads(user.userId).map((lead) => ({
    jobTaskTitle: lead.title,
    companyOrBusinessName: lead.company_name,
    countryOrCity: lead.location,
    taskType: lead.opportunity_type,
    budgetOrSalary: lead.budget,
    leadScore: lead.lead_score,
    shortDescription: lead.description,
    contactPersonName: lead.contact_person,
    emailAddress: lead.email,
    phoneNumber: lead.phone,
    messagingHandle: lead.messaging_handle,
    companyWebsite: lead.company_website,
    contactPageLink: lead.contact_page_link,
    sourceWebsite: lead.source_website,
    originalPostingLink: lead.source_link,
    postingDate: lead.posting_date,
    language: lead.language,
    discoveredFrom: lead.discovered_from
  }));

  if (format === "json") {
    sendJson(res, 200, { leads: rows }, { "Content-Disposition": 'attachment; filename="leads.json"' });
    return;
  }

  res.writeHead(200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="leads.csv"'
  });
  res.end(toCsv(rows));
}

async function handleOutreach(req, res) {
  const user = requireUser(req, res);
  if (!user) return;
  sendJson(res, 200, generateOutreachMessage(await collectJsonBody(req)));
}

async function handleMe(req, res) {
  const user = getAuthUser(req);
  sendJson(res, 200, user ? { user, stats: getUserStats(user.userId) } : { user: null });
}

async function handleBillingCheckout(req, res) {
  const user = requireUser(req, res);
  if (!user) return;
  sendJson(res, 200, createCheckoutSession(user, (await collectJsonBody(req)).planType));
}

async function handleBillingUpgrade(req, res) {
  const user = requireUser(req, res);
  if (!user) return;
  sendJson(res, 200, { user: applyPlanUpgrade(user.userId, (await collectJsonBody(req)).planType) });
}

function serveStatic(req, res, url) {
  const routeMap = { "/": "/index.html", "/login": "/login.html", "/signup": "/signup.html", "/dashboard": "/dashboard.html" };
  const requestedPath = routeMap[url.pathname] || url.pathname;
  const filePath = path.join(publicDir, path.normalize(requestedPath));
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

startCollector(config.autoCollectIntervalMs);

const server = http.createServer(async (req, res) => {
  if (!applyRateLimit(req, res)) return;
  const url = buildRequestUrl(req);

  try {
    if (url.pathname === "/signup" && req.method === "POST") return void await handleSignup(req, res);
    if (url.pathname === "/login" && req.method === "POST") return void await handleLogin(req, res);
    if (url.pathname === "/logout" && req.method === "POST") return void await handleLogout(req, res);
    if (url.pathname === "/reset-password/request" && req.method === "POST") return void await handleResetRequest(req, res);
    if (url.pathname === "/reset-password/confirm" && req.method === "POST") return void await handleResetPassword(req, res);
    if ((url.pathname === "/search" || url.pathname === "/api/search") && ["GET", "POST"].includes(req.method)) return void await handleSearch(req, res, url);
    if ((url.pathname === "/leads" || url.pathname === "/api/leads") && req.method === "GET") return void await handleLeads(req, res);
    if ((url.pathname === "/export" || url.pathname === "/api/export") && req.method === "GET") return void await handleExport(req, res, url);
    if ((url.pathname === "/outreach" || url.pathname === "/api/outreach-message") && req.method === "POST") return void await handleOutreach(req, res);
    if ((url.pathname === "/me" || url.pathname === "/api/me") && req.method === "GET") return void await handleMe(req, res);
    if (url.pathname === "/billing/checkout" && req.method === "POST") return void await handleBillingCheckout(req, res);
    if (url.pathname === "/billing/upgrade-simulate" && req.method === "POST") return void await handleBillingUpgrade(req, res);
    serveStatic(req, res, url);
  } catch (error) {
    sendJson(res, 400, { error: error.message || "Request failed." });
  }
});

server.listen(config.port, config.host, () => {
  console.log(`${config.appName} running on http://${config.host}:${config.port}`);
});
