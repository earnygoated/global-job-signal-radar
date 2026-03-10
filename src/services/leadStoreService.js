const { createHash } = require("crypto");
const { db } = require("../db/client");
const { generateId } = require("../lib/auth");

function leadSourceKey(lead) {
  return createHash("sha1")
    .update([lead.companyOrBusinessName, lead.jobTaskTitle, lead.countryOrCity, lead.originalPostingLink].join("::"))
    .digest("hex");
}

function mapLeadForStorage(lead) {
  const timestamp = new Date().toISOString();
  return {
    lead_id: generateId("lead"),
    source_key: leadSourceKey(lead),
    company_name: lead.companyOrBusinessName,
    title: lead.jobTaskTitle,
    location: lead.countryOrCity,
    opportunity_type: lead.taskType,
    budget: lead.budgetOrSalary,
    lead_score: lead.leadScore,
    contact_person: lead.contactPersonName,
    email: lead.emailAddress,
    phone: lead.phoneNumber,
    messaging_handle: lead.messagingHandle,
    company_website: lead.companyWebsite,
    contact_page_link: lead.contactPageLink,
    source_website: lead.sourceWebsite,
    source_link: lead.originalPostingLink,
    posting_date: lead.postingDate,
    language: lead.language,
    description: lead.shortDescription,
    discovered_from: lead.discoveredFrom,
    created_at: timestamp,
    updated_at: timestamp
  };
}

function upsertLead(lead) {
  const mapped = mapLeadForStorage(lead);
  const existing = db.prepare("SELECT lead_id FROM leads WHERE source_key = ?").get(mapped.source_key);
  if (existing) {
    db.prepare(`
      UPDATE leads SET company_name = ?, title = ?, location = ?, opportunity_type = ?, budget = ?, lead_score = ?,
      contact_person = ?, email = ?, phone = ?, messaging_handle = ?, company_website = ?, contact_page_link = ?,
      source_website = ?, source_link = ?, posting_date = ?, language = ?, description = ?, discovered_from = ?, updated_at = ?
      WHERE source_key = ?
    `).run(
      mapped.company_name,
      mapped.title,
      mapped.location,
      mapped.opportunity_type,
      mapped.budget,
      mapped.lead_score,
      mapped.contact_person,
      mapped.email,
      mapped.phone,
      mapped.messaging_handle,
      mapped.company_website,
      mapped.contact_page_link,
      mapped.source_website,
      mapped.source_link,
      mapped.posting_date,
      mapped.language,
      mapped.description,
      mapped.discovered_from,
      mapped.updated_at,
      mapped.source_key
    );
    return existing.lead_id;
  }

  db.prepare(`
    INSERT INTO leads (
      lead_id, source_key, company_name, title, location, opportunity_type, budget, lead_score,
      contact_person, email, phone, messaging_handle, company_website, contact_page_link,
      source_website, source_link, posting_date, language, description, discovered_from, created_at, updated_at
    ) VALUES (
      @lead_id, @source_key, @company_name, @title, @location, @opportunity_type, @budget, @lead_score,
      @contact_person, @email, @phone, @messaging_handle, @company_website, @contact_page_link,
      @source_website, @source_link, @posting_date, @language, @description, @discovered_from, @created_at, @updated_at
    )
  `).run(mapped);

  return mapped.lead_id;
}

function attachLeadToUser(userId, leadId) {
  db.prepare("INSERT OR IGNORE INTO user_leads (user_id, lead_id, saved_at) VALUES (?, ?, ?)")
    .run(userId, leadId, new Date().toISOString());
}

function recordSearch(userId, options, leadsReturned, creditsUsed) {
  db.prepare("INSERT INTO searches (search_id, user_id, location, filters_json, leads_returned, credits_used, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(generateId("search"), userId, options.location, JSON.stringify(options), leadsReturned, creditsUsed, new Date().toISOString());
}

function getUserLeads(userId) {
  return db.prepare(`
    SELECT l.* FROM leads l
    INNER JOIN user_leads ul ON ul.lead_id = l.lead_id
    WHERE ul.user_id = ?
    ORDER BY l.lead_score DESC, l.updated_at DESC
  `).all(userId);
}

function getUserStats(userId) {
  const leadsDiscovered = db.prepare("SELECT COUNT(*) AS count FROM user_leads WHERE user_id = ?").get(userId).count;
  const lastSearch = db.prepare("SELECT created_at, location FROM searches WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").get(userId);
  return { leadsDiscovered, lastSearch };
}

function getRecentSearches(limit = 10) {
  return db.prepare("SELECT * FROM searches ORDER BY created_at DESC LIMIT ?").all(limit);
}

module.exports = {
  upsertLead,
  attachLeadToUser,
  recordSearch,
  getUserLeads,
  getUserStats,
  getRecentSearches
};
