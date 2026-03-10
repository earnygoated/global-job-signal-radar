const { getRecentSearches, upsertLead } = require("./leadStoreService");
const { runProviderSearch } = require("../engine/discoveryEngine");

let timer = null;

function startCollector(intervalMs) {
  if (timer) {
    return;
  }

  const tick = async () => {
    const searches = getRecentSearches(10);
    for (const search of searches) {
      try {
        const result = await runProviderSearch(JSON.parse(search.filters_json));
        result.results.forEach((lead) => upsertLead(lead));
      } catch {
        // Ignore collector errors to keep the loop alive.
      }
    }
  };

  timer = setInterval(tick, intervalMs);
  timer.unref?.();
}

module.exports = { startCollector };
