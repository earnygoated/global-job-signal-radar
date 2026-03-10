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
const { consumeCredits } = require("../services/userService");
const { upsertLead, attachLeadToUser, recordSearch } = require("../services/leadStoreService");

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

function buildMeta(results, fromCache, providerNames, creditsUsed = 0) {
  const recentCount = results.filter((item) => shouldKeepByDate(item.postingDate, 7)).length;
  return {
    fromCache,
    providerNames,
    creditsUsed,
    counts: {
      total: results.length,
      jobs: results.filter((item) => item.taskType === "Job").length,
      gigs: results.filter((item) => item.taskType === "Small Gig").length,
      recent7Days: recentCount
    }
  };
}

async function enrichLead(item, location) {
  const translation = await translateIfNeeded(item.shortDescription || "", item.language);
  const contactData = extractContacts([
    item.shortDescription,
    item.emailAddress,
    item.phoneNumber,
    item.messagingHandle,
    item.contactPageLink,
    item.companyWebsite
  ].filter(Boolean).join("\n"));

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

  enriched.budgetEstimate = inferBudgetRange(`${enriched.budgetOrSalary} ${enriched.shortDescription}`);
  enriched.leadScore = scoreLead(enriched);
  enriched.outreachEmail = buildEmailDraft(enriched, location);
  return enriched;
}

async function runProviderSearch(options) {
  const cached = cache.get(options);
  if (cached) {
    return { ...cached, meta: buildMeta(cached.results, true, cached.meta.providerNames, 0) };
  }

  const providers = getProviders(options.mode);
  const providerNames = providers.map((provider) => provider.name);
  const batches = await Promise.all(
    providers.map((provider) => provider.search(options).catch(() => []))
  );

  const enriched = await Promise.all(batches.flat().map((item) => enrichLead(item, options.location)));
  const results = dedupeResults(
    enriched.filter((item) => {
      const kindAllowed =
        (options.includeJobs && item.taskType === "Job") ||
        (options.includeGigs && item.taskType === "Small Gig");
      return kindAllowed && shouldKeepByDate(item.postingDate, options.daysBack);
    })
  )
    .sort((a, b) => b.leadScore - a.leadScore)
    .slice(0, options.limit);

  const response = {
    query: options,
    generatedAt: new Date().toISOString(),
    total: results.length,
    results,
    meta: buildMeta(results, false, providerNames, 0)
  };

  cache.set(options, response);
  return response;
}

async function runDiscovery(input, context = {}) {
  const options = normalizeInput(input);
  const searchResult = await runProviderSearch(options);
  const creditsToConsume = Math.min(searchResult.results.length, options.limit);

  if (context.userId) {
    consumeCredits(context.userId, creditsToConsume);
    for (const lead of searchResult.results) {
      const leadId = upsertLead(lead);
      attachLeadToUser(context.userId, leadId);
    }
    recordSearch(context.userId, options, searchResult.results.length, creditsToConsume);
  }

  return {
    ...searchResult,
    meta: buildMeta(searchResult.results, searchResult.meta.fromCache, searchResult.meta.providerNames, creditsToConsume)
  };
}

function generateOutreachMessage(input) {
  if (!input || !input.lead) {
    throw new Error("Lead payload is required.");
  }

  return buildEmailDraft(input.lead, input.location || input.lead.countryOrCity || "your market");
}

module.exports = { runDiscovery, runProviderSearch, generateOutreachMessage };
