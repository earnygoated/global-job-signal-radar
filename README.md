# Global Job Signal Radar

A production-oriented lead-generation platform for freelancers who want to find small online jobs, local business gigs, and foreigner-friendly hiring signals worldwide.

## What it does

- Search any country or city
- Surface jobs, small gigs, and local hiring signals
- Prioritize recent opportunities
- Extract contact details and fallback contact links
- Score leads from 0-100
- Generate outreach messages for each lead
- Export search results as CSV or JSON
- Cache recent queries and apply simple in-memory rate limiting

## Current implementation status

This repository is structured for production deployment and extension, but the sandbox used to build it does not have internet access. Because of that, the provider system is implemented as a live-ready architecture with deterministic source adapters and sample data instead of direct scraping of Indeed, LinkedIn, Craigslist, OLX, Gumtree, Google Maps, Yelp, and other sites.

To connect real live sources, plug Playwright or fetch-based crawlers into the provider layer.

## Run locally

Requirements:

- Node.js 18+

Steps:

1. Copy `.env.example` to `.env`
2. Start the server:

```bash
node src/server.js
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

See [.env.example](C:/Users/amits/OneDrive/Documents/New%20project/.env.example)

Key values:

- `PORT`
- `HOST`
- `CACHE_TTL_MS`
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX_REQUESTS`
- `DEFAULT_DAYS_BACK`
- `MAX_RESULTS`

## API

### Search

`GET /search?location=Germany&daysBack=7&includeJobs=true&includeGigs=true`

`POST /search`

```json
{
  "location": "Germany",
  "daysBack": 7,
  "includeJobs": true,
  "includeGigs": true,
  "mode": "auto"
}
```

### Export

- `POST /export?format=csv`
- `POST /export?format=json`
- `GET /export?location=Dubai&format=csv`

### Outreach message

`POST /outreach-message`

```json
{
  "location": "Dubai",
  "lead": {
    "companyOrBusinessName": "Sweet Crumb Bakery",
    "countryOrCity": "Dubai, UAE",
    "jobTaskTitle": "WordPress fixes for bakery menu site",
    "shortDescription": "Small business wants website text changes.",
    "contactPersonName": "Mariam Hassan"
  }
}
```

## Architecture

- [src/server.js](C:/Users/amits/OneDrive/Documents/New%20project/src/server.js): HTTP server, routing, export endpoints, rate limiting
- [src/engine/discoveryEngine.js](C:/Users/amits/OneDrive/Documents/New%20project/src/engine/discoveryEngine.js): orchestration, cache, enrichment, scoring
- [src/providers/index.js](C:/Users/amits/OneDrive/Documents/New%20project/src/providers/index.js): provider registry
- [src/providers/aggregatorProvider.js](C:/Users/amits/OneDrive/Documents/New%20project/src/providers/aggregatorProvider.js): job boards and classifieds source generation layer
- [src/providers/localBusinessProvider.js](C:/Users/amits/OneDrive/Documents/New%20project/src/providers/localBusinessProvider.js): local business signals
- [src/providers/playwrightProvider.template.js](C:/Users/amits/OneDrive/Documents/New%20project/src/providers/playwrightProvider.template.js): live browser scraping extension point
- [public/index.html](C:/Users/amits/OneDrive/Documents/New%20project/public/index.html): Tailwind UI
- [public/app.js](C:/Users/amits/OneDrive/Documents/New%20project/public/app.js): search, export, outreach generation

## Deployment

### Docker

```bash
docker build -t global-job-signal-radar .
docker run -p 3000:3000 --env-file .env global-job-signal-radar
```

### Render / Railway

Use:

- Build command: none required
- Start command: `node src/server.js`
- Runtime: Node 18+
- Add env vars from `.env.example`

## Next production step

Integrate real providers for each target site, add proxy-aware crawling if needed, and replace the language and search stubs with live translation and browser automation.
