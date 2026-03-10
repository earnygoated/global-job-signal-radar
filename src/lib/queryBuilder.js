function slugify(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function inferLocationProfile(location) {
  const normalized = String(location || "").trim();
  const primaryName = normalized.split(",")[0].trim() || normalized;
  const slug = slugify(primaryName);

  return {
    primaryName,
    displayName: normalized,
    slug,
    searchUrl: `https://www.google.com/search?q=${encodeURIComponent(primaryName + " hiring remote freelancer needed")}`,
    classifiedsUrl: `https://www.google.com/search?q=${encodeURIComponent(primaryName + " classifieds gig data entry website fix")}`,
    directoryUrl: `https://www.google.com/search?q=${encodeURIComponent(primaryName + " local business directory contact")}`
  };
}

function buildSeedQueries(locationProfile, options) {
  const queries = [
    `${locationProfile.primaryName} hiring foreigners remote`,
    `${locationProfile.primaryName} assistant needed`,
    `${locationProfile.primaryName} data entry help`,
    `${locationProfile.primaryName} freelancer needed website fix`,
    `${locationProfile.primaryName} remote help needed`,
    `${locationProfile.primaryName} Excel cleanup`,
    `${locationProfile.primaryName} small business virtual assistant`,
    `${locationProfile.primaryName} lead generation help`
  ];

  if (options.includeJobs && !options.includeGigs) {
    return queries.filter((query) => /hiring|remote/.test(query));
  }

  if (options.includeGigs && !options.includeJobs) {
    return queries.filter((query) => !/hiring foreigners|remote help needed/.test(query));
  }

  return queries;
}

module.exports = { inferLocationProfile, buildSeedQueries, slugify };
