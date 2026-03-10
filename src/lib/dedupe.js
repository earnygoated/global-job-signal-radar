function buildKey(item) {
  return [
    item.jobTaskTitle,
    item.companyOrBusinessName,
    item.countryOrCity,
    item.originalPostingLink,
    item.emailAddress
  ]
    .map((value) => String(value || "").trim().toLowerCase())
    .join("::");
}

function dedupeResults(items) {
  const map = new Map();

  for (const item of items) {
    const key = buildKey(item);
    const current = map.get(key);

    if (!current || item.leadScore > current.leadScore) {
      map.set(key, item);
    }
  }

  return Array.from(map.values());
}

module.exports = { dedupeResults };
