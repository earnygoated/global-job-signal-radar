const columns = [
  "jobTaskTitle",
  "companyOrBusinessName",
  "countryOrCity",
  "taskType",
  "budgetOrSalary",
  "leadScore",
  "shortDescription",
  "contactPersonName",
  "emailAddress",
  "phoneNumber",
  "messagingHandle",
  "companyWebsite",
  "contactPageLink",
  "sourceWebsite",
  "originalPostingLink",
  "postingDate",
  "language",
  "discoveredFrom"
];

function escapeCsv(value) {
  const text = String(value == null ? "" : value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows) {
  return [
    columns.join(","),
    ...rows.map((row) => columns.map((column) => escapeCsv(row[column])).join(","))
  ].join("\n");
}

module.exports = { toCsv, columns };
