<p align="center">
  <img src="apps/web/public/logos/actionpin_logo.svg" alt="ActionPin logo" width="220">
</p>

<p align="center">
  <strong>Try the hosted product:</strong>
  <a href="https://actionpin.dev/">actionpin.dev</a>
</p>

# ActionPin

ActionPin is a GitHub-native security product for GitHub Actions workflows.

It helps small engineering teams discover risky workflow patterns, review findings in a shared dashboard, open remediation pull requests, and block unsafe workflow changes before they merge.

## Try it first

The fastest way to evaluate ActionPin is the hosted version at [actionpin.dev](https://actionpin.dev/).

If you want to scan repositories without deploying the stack yourself, start there. The self-hosting and deployment instructions below are for teams that specifically want to run their own instance.

## What it does

- Scans GitHub Actions workflow files for high-signal security issues
- Tracks repository, organization, and policy posture in a web dashboard
- Opens remediation pull requests for selected findings
- Posts GitHub-native status checks for pull request workflow changes
- Runs on a three-service architecture: `web`, `api`, and `worker`

## Monorepo layout

- `apps/web`: Next.js web application and hosted webhook proxy
- `apps/api`: Bun + Hono API for webhooks and internal endpoints
- `apps/worker`: Bun + BullMQ worker for scans, fixes, digests, and AI jobs
- `packages/*`: shared libraries for auth, billing, config, database access, queueing, rules, AI, and UI

## Requirements

- Node.js `>= 20`
- Bun `>= 1.3`
- pnpm `9`
- PostgreSQL
- Redis

## Local development

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy the example environment file and fill in the required values:

   ```bash
   cp .env.example .env
   ```

3. Run database migrations:

   ```bash
   pnpm --filter @workspace/db db:migrate
   ```

4. Start the full monorepo:

   ```bash
   pnpm dev
   ```

5. Validate the workspace before opening a pull request:

   ```bash
   pnpm lint
   pnpm test
   pnpm typecheck
   ```

The default local URLs are:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`

## Environment variables

Use [.env.example](/Users/calin/Dev/ActionPin/.env.example) as the source of truth.

Minimum variables for a useful self-hosted deployment:

- `APP_URL`
- `ACTIONPIN_API_BASE_URL`
- `DATABASE_URL`
- `REDIS_URL`
- `GITHUB_APP_ID`
- `GITHUB_APP_CLIENT_ID`
- `GITHUB_APP_CLIENT_SECRET`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_WEBHOOK_SECRET`
- `SESSION_SECRET`

Optional features require additional credentials:

- Billing: `STRIPE_*`
- Email delivery: `RESEND_API_KEY`, `EMAIL_FROM`
- Google sign-in: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- AI recommendations: `AI_GATEWAY_API_KEY`
- Observability: `SENTRY_DSN`, `POSTHOG_*`

`GITHUB_APP_PRIVATE_KEY` may be stored as a PEM string with escaped newlines. The app normalizes `\\n` to real newlines at runtime.

## Deploying ActionPin

The repo is set up for a split deployment:

- `apps/web` on Vercel
- `apps/api` on Fly.io using [fly.api.toml](/Users/calin/Dev/ActionPin/fly.api.toml)
- `apps/worker` on Fly.io using [fly.worker.toml](/Users/calin/Dev/ActionPin/fly.worker.toml)

### 1. Provision shared infrastructure

Create:

- one PostgreSQL database
- one Redis instance
- a GitHub App

If you want billing or email:

- a Stripe account and products/prices
- a Resend account and verified sender

### 2. Configure the GitHub App

Point the GitHub App at your deployed services:

- Homepage URL: `https://<your-web-domain>`
- Callback URL: `https://<your-web-domain>/api/auth/callback/github`
- Setup URL: `https://<your-web-domain>/api/auth/github/callback`
- Webhook URL: `https://<your-api-domain>/webhooks/github`

Set the resulting app credentials in your environment:

- `GITHUB_APP_ID`
- `GITHUB_APP_CLIENT_ID`
- `GITHUB_APP_CLIENT_SECRET`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_WEBHOOK_SECRET`
- `GITHUB_APP_SLUG`

### 3. Deploy the web app to Vercel

Create a Vercel project from the repository root. The included [vercel.json](/Users/calin/Dev/ActionPin/vercel.json) already builds the Next.js app from the monorepo.

Set at least these Vercel environment variables:

- `NODE_ENV=production`
- `APP_URL=https://<your-web-domain>`
- `ACTIONPIN_API_BASE_URL=https://<your-api-domain>`
- `DATABASE_URL`
- `REDIS_URL`
- `SESSION_SECRET`
- `BETTER_AUTH_SECRET`
- GitHub app variables from the previous step

If you enable billing or email in the hosted UI, also set the relevant `STRIPE_*`, `RESEND_API_KEY`, and `EMAIL_FROM` variables.

### 4. Deploy the API to Fly.io

Create the Fly app and set secrets:

```bash
fly apps create actionpin-api
fly secrets set -c fly.api.toml \
  APP_URL=https://<your-web-domain> \
  DATABASE_URL=postgres://... \
  REDIS_URL=redis://... \
  GITHUB_APP_ID=... \
  GITHUB_APP_CLIENT_ID=... \
  GITHUB_APP_CLIENT_SECRET=... \
  GITHUB_APP_PRIVATE_KEY='-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----' \
  GITHUB_WEBHOOK_SECRET=... \
  STRIPE_SECRET_KEY=... \
  STRIPE_WEBHOOK_SECRET=... \
  RESEND_API_KEY=... \
  EMAIL_FROM=updates@example.com

fly deploy -c fly.api.toml
```

The API Fly config uses `release_command` to run database migrations during deploy.

### 5. Deploy the worker to Fly.io

Create the worker app, set matching shared secrets, and deploy:

```bash
fly apps create actionpin-worker
fly secrets set -c fly.worker.toml \
  DATABASE_URL=postgres://... \
  REDIS_URL=redis://... \
  GITHUB_APP_ID=... \
  GITHUB_APP_CLIENT_ID=... \
  GITHUB_APP_CLIENT_SECRET=... \
  GITHUB_APP_PRIVATE_KEY='-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----' \
  RESEND_API_KEY=... \
  EMAIL_FROM=updates@example.com

fly deploy -c fly.worker.toml
```

If you use AI features or weekly digests, also set:

- `AI_GATEWAY_API_KEY`
- `ACTIONPIN_AI_MODEL_GENERAL`
- `ACTIONPIN_AI_MODEL_FAST`
- `ACTIONPIN_WEEKLY_DIGEST_CRON`

### 6. Configure Stripe webhooks

If billing is enabled, point Stripe to the web app webhook proxy:

- `https://<your-web-domain>/webhooks/stripe`

The web app forwards Stripe events to the API using `ACTIONPIN_API_BASE_URL`.

## Open-source notes

- This repository is licensed under the GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`). See [LICENSE](/Users/calin/Dev/ActionPin/LICENSE).
- If you run a modified networked version for users, the AGPL requires you to offer the corresponding source code for that running version.
- The hosted legal copy and support emails are still branded for ActionPin. Self-hosters should review and adapt product branding, policies, and support contact details before running a public fork.
