function normalizeLocation(value) {
  return String(value || "").trim();
}

function parsePostingDate(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function shouldKeepByDate(isoDate, daysBack) {
  const age = Date.now() - new Date(isoDate).getTime();
  return age <= daysBack * 86400000;
}

function normalizeBudget(value) {
  return String(value || "Not listed").trim();
}

function inferBudgetRange(text) {
  const source = String(text || "").toLowerCase();
  if (/\$50|50 usd/.test(source)) {
    return { min: 50, max: 50 };
  }

  if (/\$[6-9]\d|\$100|\$1\d\d|\$200|budget|fixed|one-time/.test(source)) {
    return { min: 50, max: 200 };
  }

  return { min: null, max: null };
}

function classifyTaskType(item) {
  const text = `${item.jobTaskTitle} ${item.shortDescription}`.toLowerCase();
  if (/data entry|excel|spreadsheet|website|wordpress|virtual assistant|content posting|lead generation|automation/.test(text)) {
    return "Small Gig";
  }

  return item.taskType || "Job";
}

module.exports = {
  normalizeBudget,
  normalizeLocation,
  parsePostingDate,
  shouldKeepByDate,
  inferBudgetRange,
  classifyTaskType
};
