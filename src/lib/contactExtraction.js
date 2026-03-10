const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_REGEX = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const MESSAGING_REGEX = /(whatsapp|telegram|tg)\s*[:\-]?\s*([+@\w\d\s-]{4,})/gi;
const URL_REGEX = /https?:\/\/[^\s)]+/gi;

function findFirst(text, regex) {
  const match = String(text || "").match(regex);
  return match ? match[0].trim() : "";
}

function extractContacts(text) {
  const source = String(text || "");
  const messageMatch = source.match(MESSAGING_REGEX);
  const urls = source.match(URL_REGEX) || [];

  return {
    emailAddress: findFirst(source, EMAIL_REGEX),
    phoneNumber: findFirst(source, PHONE_REGEX),
    messagingHandle: messageMatch ? messageMatch[0].trim() : "",
    contactPageLink: urls.find((url) => /contact|about|careers/i.test(url)) || ""
  };
}

function deriveEmailFromWebsite(website) {
  const host = String(website || "").replace(/^https?:\/\//, "").split("/")[0];
  if (!host || !host.includes(".")) {
    return "";
  }

  return `hello@${host}`;
}

function enrichContactFallbacks(item, extracted) {
  return {
    contactPersonName: item.contactPersonName || "Not listed",
    emailAddress: item.emailAddress || extracted.emailAddress || deriveEmailFromWebsite(item.website) || "Not listed",
    phoneNumber: item.phoneNumber || extracted.phoneNumber || "Not listed",
    messagingHandle: item.messagingHandle || extracted.messagingHandle || "Not listed",
    companyWebsite: item.companyWebsite || item.website || "Not listed",
    contactPageLink: item.contactPageLink || extracted.contactPageLink || item.website || "Not listed"
  };
}

module.exports = { extractContacts, enrichContactFallbacks, deriveEmailFromWebsite };
