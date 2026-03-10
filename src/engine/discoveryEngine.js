const { getProviders } = require("../providers");
const { extractContacts, enrichContactFallbacks } = require("../lib/contactExtraction");
const { dedupeResults } = require("../lib/dedupe");
const { scoreLead } = require("../lib/leadScoring");
const {
  normalizeBudget,
  normalizeLocation,
  parsePostingDate,
  shouldKeepByDate,
  inferBudgetRange,
  classifyTaskType
} = require("../lib/normalizers");
const { translateIfNeeded } = require("../lib/translator");
const { buildEmailDraft } = require("../lib/emailGenerator");
const { QueryCache } = require("../lib/cache");
const { config } = require("../config");

const cache = new QueryCache(config.cacheTtlMs);

function normalizeInput(input) {
  if (!input.location || !String(input.location).trim()) {
    throw new Error("A country or city is required.");
  }

  const daysBack = Number.isFinite(Number(input.daysBack)) ? Number(input.daysBack) : config.defaultDaysBack;

  return {
    location: String(input.location).trim(),
    includeJobs: input.includeJobs !== false,
    includeGigs: input.includeGigs !== false,
    daysBack,
    mode: input.mode || "auto",
    limit: Math.min(config.maxResults, Number(input.limit) || config.maxResults)
  };
}

function buildMeta(results, fromCache, providerNames) {
  const recentCount = results.filter((item) => shouldKeepByDate(item.postingDate, 7)).length;
  const jobs = results.filter((item) => item.taskType === "Job").length;
  const gigs = results.filter((item) => item.taskType === "Small Gig").length;

  return {
    fromCache,
    providerNames,
    counts: {
      total: results.length,
      jobs,
      gigs,
      recent7Days: recentCount
    }
  };
}

async function enrichLead(item, location) {
  const translation = await translateIfNeeded(item.shortDescription || "", item.language);
  const contactData = extractContacts(
    [
      item.shortDescription,
      item.emailAddress,
      item.phoneNumber,
      item.messagingHandle,
      item.contactPageLink,
      item.companyWebsite
    ].filter(Boolean).join("\n")
  );

  const enriched = {
    ...item,
    ...enrichContactFallbacks(item, contactData),
    countryOrCity: normalizeLocation(item.countryOrCity || location),
    shortDescription: translation.translatedText,
    language: translation.language,
    postingDate: parsePostingDate(item.postingDate),
    taskType: classifyTaskType(item),
    budgetOrSalary: normalizeBudget(item.budgetOrSalary)
  };

  const budgetRange = inferBudgetRange(`${enriched.budgetOrSalary} ${enriched.shortDescription}`);
  enriched.budgetEstimate = budgetRange;
  enriched.leadScore = scoreLead(enriched);
  enriched.outreachEmail = buildEmailDraft(enriched, location);
  return enriched;
}

async function runDiscovery(input) {
  const options = normalizeInput(input);
  const cached = cache.get(options);
  if (cached) {
    return {
      ...cached,
      meta: buildMeta(cached.results, true, cached.meta.providerNames)
    };
  }

  const providers = getProviders(options.mode);
  const providerNames = providers.map((provider) => provider.name);
  const providerResults = await Promise.all(
    providers.map((provider) => provider.search(options).catch((error) => [{
      jobTaskTitle: `Provider error: ${provider.name}`,
      companyOrBusinessName: provider.name,
      countryOrCity: options.location,
      taskType: "Job",
      budgetOrSalary: "Not listed",
      shortDescription: error.message || "Provider failed",
      contactPersonName: "Not listed",
      emailAddress: "Not listed",
      phoneNumber: "Not listed",
      messagingHandle: "Not listed",
      website: "Not listed",
      companyWebsite: "Not listed",
      contactPageLink: "Not listed",
      sourceWebsite: "Not listed",
      originalPostingLink: "Not listed",
      postingDate: new Date().toISOString(),
      language: "en",
      discoveredFrom: "Error fallback"
    }]))
  );

  const enriched = await Promise.all(providerResults.flat().map((item) => enrichLead(item, options.location)));
  const filtered = enriched.filter((item) => {
    const kindAllowed =
      (options.includeJobs && item.taskType === "Job") ||
      (options.includeGigs && item.taskType === "Small Gig");
    return kindAllowed && shouldKeepByDate(item.postingDate, options.daysBack);
  });

  const deduped = dedupeResults(filtered)
    .sort((a, b) => b.leadScore - a.leadScore)
    .slice(0, options.limit);

  const response = {
    query: options,
    generatedAt: new Date().toISOString(),
    total: deduped.length,
    results: deduped,
    meta: buildMeta(deduped, false, providerNames)
  };

  cache.set(options, response);
  return response;
}

function generateOutreachMessage(input) {
  if (!input || !input.lead) {
    throw new Error("Lead payload is required.");
  }

  return buildEmailDraft(input.lead, input.location || input.lead.countryOrCity || "your market");
}

module.exports = { runDiscovery, generateOutreachMessage };
