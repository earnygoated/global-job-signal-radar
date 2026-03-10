const curatedRows = [
  {
    jobTaskTitle: "Remote customer support for multilingual applicants",
    companyOrBusinessName: "Northline Services",
    countryOrCity: "Berlin, Germany",
    taskType: "Job",
    budgetOrSalary: "EUR 2800/month",
    shortDescription: "Recent remote support role with international applicant language. Company lists direct careers contact.",
    contactPersonName: "Anna Keller",
    emailAddress: "careers@northline-services.example",
    phoneNumber: "+49 30 5555 1200",
    messagingHandle: "Not listed",
    website: "https://northline-services.example",
    companyWebsite: "https://northline-services.example",
    contactPageLink: "https://northline-services.example/careers",
    sourceWebsite: "https://www.indeed.com",
    originalPostingLink: "https://www.indeed.com/viewjob?jk=example1",
    postingDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    language: "en",
    discoveredFrom: "Curated sample"
  },
  {
    jobTaskTitle: "WordPress fixes for bakery menu site",
    companyOrBusinessName: "Sweet Crumb Bakery",
    countryOrCity: "Dubai, UAE",
    taskType: "Small Gig",
    budgetOrSalary: "$85 fixed",
    shortDescription: "Small business wants website text changes, image updates, and contact form repair.",
    contactPersonName: "Mariam Hassan",
    emailAddress: "hello@sweetcrumbbakery.example",
    phoneNumber: "+971 50 555 8080",
    messagingHandle: "WhatsApp: +971 50 555 8080",
    website: "https://sweetcrumbbakery.example",
    companyWebsite: "https://sweetcrumbbakery.example",
    contactPageLink: "https://sweetcrumbbakery.example/contact",
    sourceWebsite: "https://www.dubizzle.com",
    originalPostingLink: "https://www.dubizzle.com/example-gig",
    postingDate: new Date(Date.now() - 1 * 86400000).toISOString(),
    language: "en",
    discoveredFrom: "Curated sample"
  }
];

const sampleOpportunityProvider = {
  name: "sample-opportunities",
  async search(options) {
    const needle = options.location.toLowerCase();
    return curatedRows.filter((row) => row.countryOrCity.toLowerCase().includes(needle));
  }
};

module.exports = { sampleOpportunityProvider };
