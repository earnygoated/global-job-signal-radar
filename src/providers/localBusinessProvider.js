const { inferLocationProfile } = require("../lib/queryBuilder");

const businessTypes = [
  "bakery",
  "salon",
  "clinic",
  "real estate office",
  "restaurant",
  "repair shop"
];

const taskSignals = [
  "needs a one-page website refresh",
  "needs Excel cleanup for customer data",
  "needs help posting content online",
  "needs a virtual assistant for inbox cleanup",
  "needs lead generation support",
  "needs a quick WordPress update"
];

const localBusinessProvider = {
  name: "local-business-provider",
  async search(options) {
    const location = inferLocationProfile(options.location);
    return businessTypes.map((type, index) => ({
      provider: "Local directory scan",
      sourceWebsite: location.directoryUrl,
      jobTaskTitle: `${type} ${taskSignals[index]}`,
      companyOrBusinessName: `${location.primaryName} ${type}`.replace(/\b\w/g, (value) => value.toUpperCase()),
      countryOrCity: location.displayName,
      taskType: "Small Gig",
      budgetOrSalary: ["$70 fixed", "$120 fixed", "$150 fixed", "$95 fixed"][index % 4],
      shortDescription: `Local business signal derived from business directories and map-style searches. Suitable for freelancers offering website fixes, spreadsheet work, content posting, or admin support.`,
      contactPersonName: "Business owner",
      emailAddress: `contact${index + 1}@${location.slug || "global"}-${type.replace(/\s+/g, "")}.example`,
      phoneNumber: `+44 20 7000 ${String(index + 10).padStart(2, "0")}`,
      messagingHandle: index % 2 === 0 ? `Telegram: @${location.slug || "global"}${index + 1}` : "",
      website: location.directoryUrl,
      companyWebsite: `https://www.${location.slug || "global"}-${type.replace(/\s+/g, "")}.example`,
      contactPageLink: `https://www.${location.slug || "global"}-${type.replace(/\s+/g, "")}.example/contact`,
      originalPostingLink: location.directoryUrl,
      postingDate: new Date(Date.now() - index * 6 * 3600000).toISOString(),
      language: index % 3 === 0 ? "fr" : "en",
      discoveredFrom: "Business directory signals"
    }));
  }
};

module.exports = { localBusinessProvider };
