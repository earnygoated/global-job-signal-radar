const form = document.getElementById("searchForm");
const summary = document.getElementById("summary");
const metrics = document.getElementById("metrics");
const cacheBadge = document.getElementById("cacheBadge");
const tbody = document.getElementById("resultsTableBody");
const jsonOutput = document.getElementById("jsonOutput");
const outreachOutput = document.getElementById("outreachOutput");
const messageMeta = document.getElementById("messageMeta");
const exportCsvButton = document.getElementById("exportCsv");
const exportJsonButton = document.getElementById("exportJson");
const copyMessageButton = document.getElementById("copyMessage");

let latestPayload = null;
let latestResult = null;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function metricCard(label, value) {
  return `
    <div class="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
      <div class="text-xs uppercase tracking-[0.25em] text-slate-400">${escapeHtml(label)}</div>
      <div class="mt-2 text-2xl font-semibold text-white">${escapeHtml(value)}</div>
    </div>
  `;
}

function renderMetrics(data) {
  metrics.innerHTML = [
    metricCard("Total leads", data.total),
    metricCard("Recent 7 days", data.meta.counts.recent7Days),
    metricCard("Jobs", data.meta.counts.jobs),
    metricCard("Small gigs", data.meta.counts.gigs)
  ].join("");

  cacheBadge.textContent = data.meta.fromCache ? "Cached result" : "Fresh query";
}

function renderRows(rows) {
  tbody.innerHTML = "";

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="10" class="px-4 py-8 text-center text-slate-400">No recent opportunities found for this query.</td></tr>';
    return;
  }

  rows.forEach((row, index) => {
    const tr = document.createElement("tr");
    tr.className = "align-top";
    tr.innerHTML = `
      <td class="px-4 py-4">
        <div class="font-medium text-white">${escapeHtml(row.jobTaskTitle)}</div>
        <div class="mt-2 max-w-xs text-xs leading-5 text-slate-400">${escapeHtml(row.shortDescription)}</div>
      </td>
      <td class="px-4 py-4 text-slate-200">${escapeHtml(row.companyOrBusinessName)}</td>
      <td class="px-4 py-4 text-slate-300">${escapeHtml(row.countryOrCity)}</td>
      <td class="px-4 py-4">
        <span class="rounded-full ${row.taskType === "Job" ? "bg-cyan-500/15 text-cyan-200" : "bg-orange-500/15 text-orange-200"} px-3 py-1 text-xs font-medium">${escapeHtml(row.taskType)}</span>
      </td>
      <td class="px-4 py-4 text-slate-200">${escapeHtml(row.budgetOrSalary)}</td>
      <td class="px-4 py-4">
        <div class="inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-200">${escapeHtml(row.leadScore)}/100</div>
      </td>
      <td class="px-4 py-4 text-xs leading-5 text-slate-300">
        <div>${escapeHtml(row.contactPersonName)}</div>
        <div>${escapeHtml(row.emailAddress)}</div>
        <div>${escapeHtml(row.phoneNumber)}</div>
        <div>${escapeHtml(row.messagingHandle)}</div>
      </td>
      <td class="px-4 py-4 text-slate-300">${escapeHtml(formatDate(row.postingDate))}</td>
      <td class="px-4 py-4 text-xs text-slate-300">
        <a class="text-emerald-300 underline-offset-4 hover:underline" href="${escapeHtml(row.originalPostingLink)}" target="_blank" rel="noreferrer">Original</a>
        <div class="mt-1">${escapeHtml(row.discoveredFrom)}</div>
      </td>
      <td class="px-4 py-4">
        <button data-index="${index}" class="generate-message rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10">Generate outreach</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function runSearch() {
  const payload = {
    location: document.getElementById("location").value.trim(),
    mode: document.getElementById("mode").value,
    daysBack: Number(document.getElementById("daysBack").value),
    includeJobs: document.getElementById("includeJobs").checked,
    includeGigs: document.getElementById("includeGigs").checked
  };

  latestPayload = payload;
  summary.textContent = "Searching opportunities...";

  const response = await fetch("/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  latestResult = data;
  jsonOutput.textContent = JSON.stringify(data, null, 2);

  if (!response.ok) {
    summary.textContent = data.error || "Search failed.";
    renderRows([]);
    metrics.innerHTML = "";
    return;
  }

  summary.textContent = `${data.total} leads found for ${data.query.location}`;
  renderMetrics(data);
  renderRows(data.results);
}

async function exportData(format) {
  if (!latestPayload) {
    summary.textContent = "Run a search before exporting.";
    return;
  }

  const response = await fetch(`/export?format=${format}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(latestPayload)
  });

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = format === "json" ? "opportunities.json" : "opportunities.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

async function generateMessage(index) {
  if (!latestResult || !latestResult.results[index]) {
    return;
  }

  const lead = latestResult.results[index];
  const response = await fetch("/outreach-message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lead, location: latestPayload.location })
  });

  const message = await response.json();
  outreachOutput.value = `Subject: ${message.subject}\n\n${message.body}`;
  messageMeta.textContent = `Prepared for ${lead.companyOrBusinessName} (${lead.countryOrCity})`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runSearch().catch((error) => {
    summary.textContent = error.message || "Search failed.";
  });
});

exportCsvButton.addEventListener("click", () => exportData("csv").catch((error) => {
  summary.textContent = error.message || "CSV export failed.";
}));

exportJsonButton.addEventListener("click", () => exportData("json").catch((error) => {
  summary.textContent = error.message || "JSON export failed.";
}));

tbody.addEventListener("click", (event) => {
  const button = event.target.closest(".generate-message");
  if (!button) {
    return;
  }

  generateMessage(Number(button.dataset.index)).catch((error) => {
    messageMeta.textContent = error.message || "Could not generate message.";
  });
});

copyMessageButton.addEventListener("click", async () => {
  if (!outreachOutput.value) {
    messageMeta.textContent = "Generate a message first.";
    return;
  }

  await navigator.clipboard.writeText(outreachOutput.value);
  messageMeta.textContent = "Outreach message copied.";
});
