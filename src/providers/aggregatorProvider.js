const { inferLocationProfile, buildSeedQueries } = require("../lib/queryBuilder");

const sourceCatalog = {
  jobs: [
    { name: "Indeed", website: "https://www.indeed.com", category: "job-board" },
    { name: "LinkedIn Jobs", website: "https://www.linkedin.com/jobs", category: "job-board" },
    { name: "Glassdoor", website: "https://www.glassdoor.com", category: "job-board" },
    { name: "Monster", website: "https://www.monster.com", category: "job-board" }
  ],
  classifieds: [
    { name: "Craigslist", website: "https://www.craigslist.org", category: "classified" },
    { name: "Gumtree", website: "https://www.gumtree.com", category: "classified" },
    { name: "OLX", website: "https://www.olx.com", category: "classified" },
    { name: "Locanto", website: "https://www.locanto.com", category: "classified" },
    { name: "Dubizzle", website: "https://www.dubizzle.com", category: "classified" }
  ],
  directories: [
    { name: "Google Maps", website: "https://maps.google.com", category: "directory" },
    { name: "Yelp", website: "https://www.yelp.com", category: "directory" },
    { name: "Yellow Pages", website: "https://www.yellowpages.com", category: "directory" }
  ]
};

function buildOpportunity(source, location, index, kind, query) {
  const gigTitles = [
    "Spreadsheet cleanup needed",
    "Website fixes for local business",
    "Virtual assistant for admin support",
    "Lead generation help needed",
    "WordPress update task",
    "Data entry support"
  ];

  const jobTitles = [
    "Remote operations coordinator",
    "Customer support role open to international applicants",
    "Remote bilingual assistant",
    "Freelance-friendly marketing assistant"
  ];

  const isGig = kind === "gig";
  const title = isGig ? gigTitles[index % gigTitles.length] : jobTitles[index % jobTitles.length];
  const company = `${location.primaryName} ${isGig ? "Small Business" : "Hiring Team"} ${index + 1}`;
  const budgets = ["$65 fixed", "$90 fixed", "$140 fixed", "$180 fixed", "$200 fixed"];
  const postingAgeHours = index * 8 + (isGig ? 2 : 5);

  return {
    provider: source.name,
    sourceWebsite: source.website,
    jobTaskTitle: title,
    companyOrBusinessName: company,
    countryOrCity: location.displayName,
    taskType: isGig ? "Small Gig" : "Job",
    budgetOrSalary: isGig ? budgets[index % budgets.length] : "Salary not listed",
    shortDescription: isGig
      ? `Signal from ${source.name} matching query "${query}". Business appears to need quick help with website updates, Excel work, data entry, or one-time admin support.`
      : `Signal from ${source.name} matching query "${query}". Role mentions remote or foreign-friendly hiring patterns and may be suitable for international applicants.`,
    contactPersonName: isGig ? "Owner / Manager" : "Recruiting Team",
    emailAddress: isGig ? `hello${index + 1}@${location.slug || "global"}-business.example` : "",
    phoneNumber: isGig ? `+1 555 010 ${String(index).padStart(2, "0")}` : "",
    messagingHandle: isGig ? `WhatsApp: +1 555 010 ${String(index).padStart(2, "0")}` : "",
    website: source.website,
    companyWebsite: `https://www.${location.slug || "global"}-${index + 1}.example`,
    contactPageLink: `https://www.${location.slug || "global"}-${index + 1}.example/contact`,
    originalPostingLink: `${source.website}/search?q=${encodeURIComponent(location.primaryName + " " + title)}`,
    postingDate: new Date(Date.now() - postingAgeHours * 3600000).toISOString(),
    language: index % 5 === 0 ? "es" : "en",
    discoveredFrom: `${source.name} ${source.category}`
  };
}

const aggregatorProvider = {
  name: "global-signal-provider",
  async search(options) {
    const location = inferLocationProfile(options.location);
    const queries = buildSeedQueries(location, options);
    const results = [];

    if (options.includeJobs) {
      sourceCatalog.jobs.forEach((source, index) => {
        results.push(buildOpportunity(source, location, index, "job", queries[index % queries.length]));
      });
    }

    if (options.includeGigs) {
      [...sourceCatalog.classifieds, ...sourceCatalog.directories].forEach((source, index) => {
        results.push(buildOpportunity(source, location, index, "gig", queries[index % queries.length]));
      });
    }

    return results;
  }
};

module.exports = { aggregatorProvider, sourceCatalog };
