const accountCards = document.getElementById("accountCards");
const searchForm = document.getElementById("searchForm");
const resultsBody = document.getElementById("resultsBody");
const summary = document.getElementById("summary");
const jsonOutput = document.getElementById("jsonOutput");
const outreachOutput = document.getElementById("outreachOutput");
const messageMeta = document.getElementById("messageMeta");
const copyMessage = document.getElementById("copyMessage");
const statusEl = document.getElementById("status");
let latestSearchResult = null;
let latestAccount = null;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function card(label, value) {
  return `<div class="rounded-2xl border border-white/10 bg-slate-950/50 p-4"><div class="text-xs uppercase tracking-[0.25em] text-slate-400">${escapeHtml(label)}</div><div class="mt-2 text-xl font-semibold">${escapeHtml(value)}</div></div>`;
}

async function loadAccount() {
  const response = await fetch("/me");
  const data = await response.json();
  if (!data.user) {
    location.href = "/login";
    return;
  }

  latestAccount = data.user;
  accountCards.innerHTML = [
    card("Email", data.user.email),
    card("Plan", data.user.planType),
    card("Credits remaining", data.user.leadCredits),
    card("Leads discovered", data.stats.leadsDiscovered),
    card("Last search", data.stats.lastSearch ? `${data.stats.lastSearch.location} · ${new Date(data.stats.lastSearch.created_at).toLocaleString()}` : "None yet")
  ].join("");
}

function renderRows(rows) {
  resultsBody.innerHTML = "";
  if (!rows.length) {
    resultsBody.innerHTML = '<tr><td colspan="7" class="px-3 py-6 text-center text-slate-400">No leads yet.</td></tr>';
    return;
  }

  rows.forEach((row, index) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="px-3 py-3 align-top"><div class="font-medium">${escapeHtml(row.jobTaskTitle || row.title)}</div><div class="mt-1 text-xs text-slate-400">${escapeHtml(row.shortDescription || row.description || "")}</div></td>
      <td class="px-3 py-3 align-top">${escapeHtml(row.companyOrBusinessName || row.company_name)}</td>
      <td class="px-3 py-3 align-top">${escapeHtml(row.taskType || row.opportunity_type)}</td>
      <td class="px-3 py-3 align-top">${escapeHtml(row.budgetOrSalary || row.budget)}</td>
      <td class="px-3 py-3 align-top"><span class="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-200">${escapeHtml(row.leadScore || row.lead_score)}/100</span></td>
      <td class="px-3 py-3 align-top text-xs text-slate-300">${escapeHtml(row.emailAddress || row.email || "Not listed")}<div>${escapeHtml(row.phoneNumber || row.phone || "")}</div></td>
      <td class="px-3 py-3 align-top"><button data-index="${index}" class="message-btn rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">Generate outreach</button></td>
    `;
    resultsBody.appendChild(tr);
  });
}

async function runSearch(event) {
  event.preventDefault();
  const payload = {
    location: document.getElementById("location").value.trim(),
    daysBack: Number(document.getElementById("daysBack").value),
    mode: document.getElementById("mode").value,
    includeJobs: document.getElementById("includeJobs").checked,
    includeGigs: document.getElementById("includeGigs").checked
  };

  statusEl.textContent = "Searching...";
  const response = await fetch("/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) {
    statusEl.textContent = data.error || "Search failed.";
    return;
  }

  latestSearchResult = data;
  summary.textContent = `${data.total} leads found · ${data.account.leadCredits} credits remaining`;
  jsonOutput.textContent = JSON.stringify(data, null, 2);
  statusEl.textContent = `Used ${data.meta.creditsUsed} credits.`;
  renderRows(data.results);
  await loadAccount();
}

async function exportLeads(format) {
  window.location.href = `/export?format=${format}`;
}

async function generateMessage(index) {
  const lead = latestSearchResult.results[index];
  const response = await fetch("/outreach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lead, location: lead.countryOrCity || lead.location })
  });
  const data = await response.json();
  outreachOutput.value = `Subject: ${data.subject}\n\n${data.body}`;
  messageMeta.textContent = `Prepared for ${lead.companyOrBusinessName || lead.company_name}`;
}

async function logout() {
  await fetch("/logout", { method: "POST" });
  location.href = "/";
}

async function upgrade(planType) {
  const response = await fetch("/billing/upgrade-simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ planType })
  });
  const data = await response.json();
  if (!response.ok) {
    statusEl.textContent = data.error || "Upgrade failed.";
    return;
  }

  statusEl.textContent = `Plan updated to ${data.user.planType}.`;
  await loadAccount();
}

searchForm.addEventListener("submit", (event) => {
  runSearch(event).catch((error) => {
    statusEl.textContent = error.message || "Search failed.";
  });
});

document.getElementById("exportCsv").addEventListener("click", () => exportLeads("csv"));
document.getElementById("exportJson").addEventListener("click", () => exportLeads("json"));
document.getElementById("logoutButton").addEventListener("click", () => logout());
resultsBody.addEventListener("click", (event) => {
  const button = event.target.closest(".message-btn");
  if (!button || !latestSearchResult) {
    return;
  }
  generateMessage(Number(button.dataset.index)).catch((error) => {
    messageMeta.textContent = error.message || "Could not generate message.";
  });
});
copyMessage.addEventListener("click", async () => {
  if (!outreachOutput.value) return;
  await navigator.clipboard.writeText(outreachOutput.value);
  messageMeta.textContent = "Message copied.";
});
document.querySelectorAll(".upgrade-btn").forEach((button) => {
  button.addEventListener("click", () => upgrade(button.dataset.plan));
});

loadAccount().then(async () => {
  const response = await fetch("/leads");
  const data = await response.json();
  if (response.ok) {
    jsonOutput.textContent = JSON.stringify(data, null, 2);
    renderRows(data.leads);
  }
}).catch(() => {
  location.href = "/login";
});
