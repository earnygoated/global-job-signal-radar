# Live Integration Blueprint

The current codebase is deployment-ready in structure but uses deterministic provider output in this offline sandbox. To convert it into a true live lead engine, extend the provider layer.

## Recommended live stack

- Node.js 18+
- Playwright for JavaScript-rendered pages
- Native `fetch` for static pages and APIs
- Rotating proxy layer only where legally permitted
- Queue or cron for periodic prefetching

## Provider workflow

1. Start with a geo-targeted search query for the user location.
2. Search job boards, classifieds, directories, and company career pages.
3. Visit listing pages and paginate.
4. Visit detail pages.
5. Extract normalized fields.
6. Visit company website if email is missing.
7. Re-score, dedupe, and cache the leads.

## Target providers

### Job boards

- Indeed
- LinkedIn Jobs
- Glassdoor
- Monster
- direct career pages

### Classifieds

- Craigslist
- Gumtree
- OLX
- Locanto
- Dubizzle
- regional sites

### Directories

- Google Maps
- Yelp
- Yellow Pages

## Fields expected from every provider

```js
{
  provider,
  sourceWebsite,
  jobTaskTitle,
  companyOrBusinessName,
  countryOrCity,
  taskType,
  budgetOrSalary,
  shortDescription,
  contactPersonName,
  emailAddress,
  phoneNumber,
  messagingHandle,
  website,
  companyWebsite,
  contactPageLink,
  originalPostingLink,
  postingDate,
  language,
  discoveredFrom
}
```

## Suggested enhancements

- Add per-provider rate limiting
- Add result snapshots to persistent storage
- Add background refresh jobs
- Add browser fingerprint rotation where lawful
- Add a real translation provider
- Add real contact page crawling and email extraction
- Add user accounts and saved search alerts
