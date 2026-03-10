function recommendService(item) {
  const text = `${item.jobTaskTitle} ${item.shortDescription}`.toLowerCase();
  if (/website|wordpress/.test(text)) {
    return "website fixes and WordPress updates";
  }

  if (/excel|spreadsheet|automation/.test(text)) {
    return "Excel cleanup and spreadsheet automation";
  }

  if (/data entry|assistant|content posting/.test(text)) {
    return "data entry and virtual assistance";
  }

  return "small online tasks and quick freelancer support";
}

function buildEmailDraft(item, location) {
  const service = recommendService(item);
  const greeting = item.contactPersonName && item.contactPersonName !== "Not listed" ? `Hi ${item.contactPersonName},` : "Hello,";

  return {
    subject: `Quick help for ${item.companyOrBusinessName || "your business"}`,
    body: `${greeting}\n\nI noticed your team in ${location} may need help with ${service}. I specialize in fast, affordable support for website updates, Excel work, data entry, and small automations.\n\nIf this opportunity is still open, I would be happy to help and can start with a small paid task right away.\n\nBest regards,\n[Your Name]`
  };
}

module.exports = { buildEmailDraft };
