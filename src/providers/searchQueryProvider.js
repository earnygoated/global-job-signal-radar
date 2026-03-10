const { buildSeedQueries, inferLocationProfile } = require("../lib/queryBuilder");

function buildStubResult(query, locationProfile, index) {
  const isGig = /data entry|spreadsheet|website|lead generation|assistant|automation/i.test(query);
  const now = Date.now();
  return {
    jobTaskTitle: isGig ? "Freelance Micro-task Opportunity" : "Remote / Foreign-Friendly Hiring Lead",
    companyOrBusinessName: `${locationProfile.primaryName} Lead Source ${index + 1}`,
    countryOrCity: locationProfile.displayName,
    taskType: isGig ? "Small Gig" : "Job",
    budgetOrSalary: isGig ? "$50-$100 estimated" : "Salary not listed",
    shortDescription: `Generated from geo-targeted query "${query}". Replace this provider with live search or headless browser parsing for production-grade results.`,
    contactPersonName: "",
    emailAddress: "",
    phoneNumber: "",
    website: locationProfile.searchUrl,
    originalPostingLink: locationProfile.searchUrl,
    postingDate: new Date(now - index * 3600000).toISOString(),
    language: "en",
    discoveredFrom: "Geo-targeted query provider"
  };
}

const searchQueryProvider = {
  name: "search-query-provider",
  async search(options) {
    const locationProfile = inferLocationProfile(options.location);
    const queries = buildSeedQueries(locationProfile, options);
    return queries.slice(0, 8).map((query, index) => buildStubResult(query, locationProfile, index));
  }
};

module.exports = { searchQueryProvider };