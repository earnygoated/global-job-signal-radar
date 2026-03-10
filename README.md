# Global Job Signal Radar

Global Job Signal Radar is now structured as a Micro-SaaS for freelancers who want to discover small online gigs, local hiring signals, and remote-friendly jobs worldwide.

## SaaS features included

- User authentication with signup, login, logout, and password reset token flow
- SQLite-backed persistence for users, sessions, searches, leads, and subscriptions
- Credit-based plans
  - Starter: free, 10 leads per day
  - Pro: $19/month, 200 leads per month
  - Agency: $49/month, 1000 leads per month
- Dashboard with account stats, lead search, saved leads, exports, and outreach generation
- Lead discovery engine with scoring, dedupe, translation hook, contact enrichment, and background collection
- Stripe-ready billing service abstraction with upgrade endpoints
- Docker and env-based deployment setup for Render or Railway

## Runtime requirement

- Node.js 22+

Reason: the app uses the built-in `node:sqlite` module for SQLite development storage.

## Quick start

1. Copy [.env.example](C:/Users/amits/OneDrive/Documents/New%20project/.env.example) to `.env`
2. Start the app:

```bash
node src/server.js
```

3. Open [http://localhost:3000](http://localhost:3000)

## Main pages

- [Landing page](C:/Users/amits/OneDrive/Documents/New%20project/public/index.html)
- [Login page](C:/Users/amits/OneDrive/Documents/New%20project/public/login.html)
- [Signup page](C:/Users/amits/OneDrive/Documents/New%20project/public/signup.html)
- [Dashboard](C:/Users/amits/OneDrive/Documents/New%20project/public/dashboard.html)

## Core backend files

- [HTTP server and routes](C:/Users/amits/OneDrive/Documents/New%20project/src/server.js)
- [Discovery engine](C:/Users/amits/OneDrive/Documents/New%20project/src/engine/discoveryEngine.js)
- [SQLite bootstrap](C:/Users/amits/OneDrive/Documents/New%20project/src/db/client.js)
- [SQLite schema](C:/Users/amits/OneDrive/Documents/New%20project/src/db/schema.sql)
- [User service](C:/Users/amits/OneDrive/Documents/New%20project/src/services/userService.js)
- [Lead storage service](C:/Users/amits/OneDrive/Documents/New%20project/src/services/leadStoreService.js)
- [Billing service](C:/Users/amits/OneDrive/Documents/New%20project/src/services/billingService.js)
- [Background collector](C:/Users/amits/OneDrive/Documents/New%20project/src/services/collectorService.js)

## API endpoints

- `POST /signup`
- `POST /login`
- `POST /logout`
- `POST /reset-password/request`
- `POST /reset-password/confirm`
- `GET|POST /search`
- `GET /leads`
- `GET /export?format=csv`
- `GET /export?format=json`
- `POST /outreach`
- `GET /me`
- `POST /billing/checkout`
- `POST /billing/upgrade-simulate`

## Stripe note

The project includes a Stripe-ready service layer, but because this sandbox has no network access or package installation, the checkout flow currently returns a development upgrade path unless real Stripe credentials and checkout logic are wired in.

## Deployment

### Docker

```bash
docker build -t global-job-signal-radar .
docker run -p 3000:3000 --env-file .env global-job-signal-radar
```

### Render / Railway

- Runtime: Node 22+
- Start command: `node src/server.js`
- Persistent disk: mount `/app/data` or set `DB_PATH` to a persistent volume
- Add env vars from `.env.example`

## Current limitation in this workspace

I could not run the app here because this sandbox does not have Node installed. The code is written for a real Node 22 environment, but it is unexecuted in this session.
