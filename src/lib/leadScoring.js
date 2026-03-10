function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function scoreLead(item) {
  let score = 0;
  const text = `${item.jobTaskTitle} ${item.shortDescription} ${item.discoveredFrom}`.toLowerCase();
  const budgetText = String(item.budgetOrSalary || "").toLowerCase();
  const sourceText = String(item.sourceWebsite || item.discoveredFrom || "").toLowerCase();
  const ageDays = Math.max(0, (Date.now() - new Date(item.postingDate).getTime()) / 86400000);

  score += Math.max(0, 30 - ageDays * 3);

  if (item.emailAddress && item.emailAddress !== "Not listed") {
    score += 18;
  }

  if (item.phoneNumber && item.phoneNumber !== "Not listed") {
    score += 8;
  }

  if (item.messagingHandle && item.messagingHandle !== "Not listed") {
    score += 6;
  }

  if (item.taskType === "Small Gig") {
    score += 14;
  }

  if (/\$50|\$60|\$70|\$80|\$90|\$100|\$1\d\d|\$200|fixed|one-time/.test(budgetText)) {
    score += 14;
  }

  if (/remote|foreign|visa|sponsorship|international|freelancer/.test(text)) {
    score += 12;
  }

  if (/craigslist|gumtree|olx|locanto|dubizzle/.test(sourceText)) {
    score += 8;
  }

  if (/small business|bakery|clinic|salon|shop|agency|restaurant/.test(text)) {
    score += 8;
  }

  if (/data entry|excel|spreadsheet|wordpress|website|automation|virtual assistant|lead generation|content posting/.test(text)) {
    score += 10;
  }

  return clamp(Math.round(score), 0, 100);
}

module.exports = { scoreLead };
