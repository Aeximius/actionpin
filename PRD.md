# ActionPin PRD

## 1. Document Purpose

This document is the implementation source of truth for the ActionPin MVP.

It is written so an AI coding agent or human engineer can build the product with minimal ambiguity. It defines:

1. The product offer
2. The MVP scope and non-goals
3. The user flows
4. The required architecture and services
5. The data model
6. The API contracts
7. The queue contracts
8. The detection rules
9. The remediation behavior
10. The security, observability, and deployment requirements

If implementation details conflict with this document, prefer the narrowest interpretation that preserves the MVP and avoids speculative scope.

---

## 2. Product Summary

### Product Name

ActionPin

### One-Line Offer

Install one GitHub App to scan GitHub Actions workflows, explain security risks, open safe remediation PRs, and block new unsafe workflow changes before they merge.

### Core Value Proposition

ActionPin is not just a scanner. It is a GitHub-native workflow hardening product for small engineering teams that:

1. Finds risky GitHub Actions workflow patterns
2. Explains why they are risky in plain English
3. Creates deterministic fix PRs for safe issues
4. Prevents regressions via PR checks and policy enforcement

### Product Category

GitHub Actions security posture and remediation for small teams.

---

## 3. Problem Statement

Small software teams rely on GitHub Actions for CI/CD, deployments, releases, and repo automation. They often:

1. Use third-party actions pinned to mutable tags instead of full SHAs
2. Grant broad `GITHUB_TOKEN` permissions
3. Use risky triggers like `pull_request_target` incorrectly
4. Store long-lived cloud credentials where OIDC would be safer
5. Merge unsafe workflow changes because nobody reviews YAML with security context

Existing tools are either:

1. Too enterprise and expensive
2. Too noisy or overly generic
3. Detection-only with weak remediation
4. Not optimized for founder-led and small engineering teams

The MVP solves this by focusing on the narrowest high-value loop:

1. scan
2. explain
3. auto-fix safe issues
4. block new unsafe changes

---

## 4. Target Users

### Primary ICP

1. Founder-led SaaS teams with 3-20 engineers
2. Engineering managers at small product startups
3. Devtools and AI-native teams that ship rapidly with GitHub Actions
4. Fractional CTOs and consultants who manage multiple client repos

### Secondary ICP

1. Open-source maintainers with active public repos
2. Small agencies running CI/CD for multiple customers

### Buyer

1. Founder
2. CTO
3. Engineering manager
4. Fractional CTO

### End User

1. Engineer who manages CI/CD
2. Engineering lead responsible for deploy workflows
3. Security-conscious maintainer

---

## 5. Jobs To Be Done

### Functional Jobs

1. Show me which repos and workflows are risky
2. Show me exactly what is wrong and why
3. Fix the obvious issues without manual YAML surgery
4. Warn or block when new workflow changes introduce risk

### Emotional Jobs

1. Reduce anxiety around GitHub Actions security
2. Avoid feeling blind to supply-chain and permission problems
3. Ship with confidence without hiring a dedicated AppSec engineer

### Social Jobs

1. Help technical leaders demonstrate that CI/CD risk is controlled
2. Give maintainers a clean way to explain and justify fixes to their teams

---

## 6. Product Offer and Packaging

### Free

1. Scan 1 public repo
2. View findings
3. No auto-fix PRs
4. No org-wide policies

### Starter

1. One-time audit for a repo or small org
2. Findings report
3. Remediation PRs for supported rules

### Team SaaS

1. GitHub App installation
2. Continuous scanning
3. PR checks on workflow changes
4. Remediation PR generation
5. Org policies
6. Weekly digest
7. Activity log

### Positioning Statement

ActionPin is best positioned as:

**GitHub Actions hardening on autopilot for small engineering teams**

Do not position it as:

1. Generic supply-chain platform
2. Full cloud security suite
3. Enterprise GRC product

---

## 7. Goals and Non-Goals

### MVP Goals

1. User can install the GitHub App and complete the first scan quickly
2. ActionPin identifies a small number of high-confidence, high-signal workflow risks
3. ActionPin can create deterministic remediation PRs for safe fixes
4. ActionPin can fail a PR check for workflow changes that violate enabled policies
5. ActionPin dashboard is useful enough to monitor repo posture without becoming a heavy security console

### Non-Goals

1. Runner-level runtime monitoring
2. Egress monitoring or sandbox enforcement
3. Secret scanning across all source files
4. Cross-platform support beyond GitHub
5. Vulnerability scanning for application dependencies
6. Custom enterprise policy DSL
7. Self-hosted deployment in MVP

---

## 8. Success Metrics

### Product Success Metrics

1. Install-to-first-scan completion rate > 70%
2. Time from install to first findings report < 10 minutes
3. At least 50% of scanned repos receive one actionable finding
4. Fix PR open rate > 30% among repos with eligible issues
5. Fix PR merge rate > 25% among generated PRs
6. 30-day retention for active orgs > 35%

### Technical Success Metrics

1. Webhook ingestion success > 99.9%
2. Scan job success > 98% excluding GitHub API outages
3. Mean scan time per repo < 120 seconds for small repos
4. Duplicate finding rate < 5% across identical rescans

---

## 9. MVP Scope

### In Scope

1. GitHub App installation and permissions
2. Repo sync and workflow discovery
3. Workflow scanning for `.github/workflows/*.yml` and `.yaml`
4. Findings storage and deduplication
5. Repo and org posture dashboard
6. PR checks for workflow-related pull requests
7. Remediation PR generation for supported rules
8. Org policy settings with repo overrides
9. Weekly summary email
10. Stripe billing for private repos

### Out of Scope

1. GitHub Enterprise Server support
2. Runtime command tracing on GitHub runners
3. Slack alerts
4. Multi-language policy DSL
5. SCIM, SSO, and enterprise procurement workflows

---

## 10. Core User Flows

### Flow A: Install and First Scan

1. User lands on the marketing site
2. User clicks `Install GitHub App`
3. User selects account and repositories
4. GitHub redirects back to ActionPin
5. ActionPin receives installation webhook
6. ActionPin syncs installations, repositories, and default branches
7. ActionPin enqueues initial scans
8. User sees onboarding page with scan progress
9. User lands on org overview showing repo risk summary and top findings

### Flow B: Manual Scan

1. User opens a repo page
2. User clicks `Run scan`
3. API enqueues `repo.scan`
4. Worker fetches workflow files and executes rules
5. Dashboard updates with findings and latest scan status

### Flow C: Workflow PR Check

1. A pull request modifies `.github/workflows/*`
2. GitHub sends PR webhook
3. ActionPin enqueues `pr.scan`
4. Worker analyzes only changed workflow files
5. ActionPin posts a GitHub check run
6. If critical policy violations exist and blocking is enabled, the check fails

### Flow D: Create Fix PR

1. User opens a finding or grouped finding set
2. User clicks `Create fix PR`
3. ActionPin generates a branch patch
4. ActionPin opens a PR against the default branch
5. PR body explains the finding, patch rationale, and any limitations

### Flow E: Weekly Digest

1. Scheduler enqueues `digest.weekly`
2. Worker calculates org summary
3. Email is sent to org admins
4. Digest includes posture changes, new findings, resolved findings, and pending fix opportunities

---

## 11. User Experience Requirements

### UX Principles

1. Keep the UI dense and operational, not flashy
2. Every finding must be understandable by a non-security specialist
3. Every finding must provide a recommended action
4. Auto-fix must feel reviewable and safe, not magical

### Required Screens

1. Marketing homepage
2. Install/connect page
3. Onboarding progress page
4. Org overview dashboard
5. Repositories list page
6. Repository detail page
7. Findings list view
8. Finding detail drawer or page
9. Policy settings page
10. Billing page
11. Activity log page

### Dashboard Information Architecture

#### Org Overview

1. Risk score
2. Repo count
3. Findings by severity
4. New findings this week
5. Open fix PR count
6. Recent activity

#### Repo Detail

1. Latest scan status
2. Risk score
3. Workflow file count
4. Findings grouped by rule
5. Eligible auto-fixes
6. Scan history

#### Finding Detail

1. Rule name
2. Severity
3. Repository
4. Workflow file path
5. Exact offending YAML snippet if available
6. Why this matters
7. Recommended fix
8. Whether auto-fix is supported
9. Links to docs or references if applicable

---

## 12. Functional Requirements

### GitHub App and Installation

1. Support GitHub App installation for user accounts and orgs
2. Persist installation metadata
3. Sync accessible repositories
4. Store app installation status and permissions
5. Handle installation created, deleted, and repositories added/removed events

### Repository and Workflow Discovery

1. Fetch default branch metadata
2. Identify workflow files in `.github/workflows/`
3. Track workflow file path and latest scanned SHA
4. Ignore non-workflow YAML outside that directory in MVP

### Workflow Scanner

1. Parse YAML reliably
2. Identify jobs, steps, triggers, permissions, and action references
3. Resolve `uses:` references
4. Evaluate enabled rules
5. Generate deterministic finding fingerprints
6. Support partial re-scan of changed workflow files for PR checks

### Findings

1. Store findings with severity, status, fingerprint, rule key, and explanation
2. Deduplicate findings across identical rescans
3. Mark findings as open, fixed, muted, or obsolete
4. Group related findings by repo and rule for PR generation

### Remediation PRs

1. Generate patches only for supported rules
2. Create or reuse bot branches safely
3. Open a PR with a consistent title and template
4. Track PR state and update finding statuses after merge/close

### Policies

1. Allow org-level policy defaults
2. Allow repo-level overrides
3. Allow rule severity override within safe bounds
4. Allow toggling whether a rule is advisory, warning, or blocking

### Notifications

1. Weekly digest emails for org admins
2. In-app activity feed
3. No Slack notifications in MVP

### Billing

1. Gate private repo scanning by plan
2. Sync plan status from Stripe
3. Prevent access to paid features when subscription is inactive

---

## 13. Detection Rules For MVP

Each rule must have:

1. `ruleKey`
2. `title`
3. `severity`
4. `description`
5. `whyItMatters`
6. `detectionLogic`
7. `autofixSupported`
8. `recommendedFix`

### Rule 1: Unpinned Third-Party Actions

**Key:** `unpinned-third-party-action`

Detect `uses: owner/repo@tag` where:

1. The action is third-party, not GitHub-maintained, and
2. The ref is not a full commit SHA

MVP behavior:

1. Flag mutable tags like `@v1`, `@v3`, `@main`, `@master`
2. Allow-list official GitHub-owned actions for configurable severity, but still prefer pinning
3. Auto-fix supported only if the current ref can be resolved safely to a concrete SHA

### Rule 2: Overbroad Workflow Permissions

**Key:** `overbroad-permissions`

Detect:

1. Missing explicit `permissions` when write access is implied
2. `write-all`
3. Job or workflow permissions broader than required by common patterns

MVP least-privilege templates:

1. read-only default template
2. release/publish template
3. PR comment template

### Rule 3: Risky `pull_request_target`

**Key:** `risky-pull-request-target`

Detect workflows triggered by `pull_request_target` when combined with:

1. checkout of untrusted head code
2. write permissions
3. secret access
4. execution of arbitrary PR-controlled commands

Auto-fix is not supported in MVP because the safe alternative is context-dependent.

### Rule 4: Long-Lived Cloud Credentials

**Key:** `long-lived-cloud-credentials`

Detect likely use of static cloud credentials in workflow env or secrets usage patterns where OIDC is the preferred safer path.

MVP heuristic support:

1. AWS access key patterns
2. GCP service account key usage pattern references
3. Azure static credential action patterns

Auto-fix is not supported in MVP.

### Rule 5: Unsafe Shell Interpolation

**Key:** `unsafe-shell-interpolation`

Detect suspicious use of user-controlled values inside `run:` commands, especially:

1. PR title/body interpolation into shell
2. branch names interpolated into shell
3. matrix/user inputs inserted unsafely into commands

Auto-fix is not supported in MVP.

### Rule 6: Untrusted Actions In Privileged Jobs

**Key:** `untrusted-actions-in-privileged-jobs`

Detect third-party actions used in jobs that also:

1. deploy to production
2. publish packages
3. use write permissions
4. have access to sensitive credentials

Auto-fix is not supported in MVP.

### Rule 7: Missing Explicit Permissions

**Key:** `missing-explicit-permissions`

Detect workflows with no explicit `permissions:` block.

This is separate from overbroad permissions to allow advisory rollout.

Auto-fix supported:

1. Insert minimal read-only workflow-level permissions where appropriate

### Rule 8: Privileged Secret Exposure Pattern

**Key:** `privileged-secret-exposure`

Detect likely unsafe secrets exposure patterns in jobs triggered by external or partially untrusted events.

Auto-fix is not supported in MVP.

---

## 14. Remediation PR Requirements

### General Behavior

1. Remediation PRs must be deterministic
2. Remediation PRs must only touch workflow files needed for the specific finding set
3. No broad reformatting of unrelated YAML
4. No fix PR for unsupported or ambiguous findings

### PR Title Format

`chore(actionpin): harden GitHub Actions workflow permissions`

or

`chore(actionpin): pin third-party actions to full SHAs`

### PR Body Must Include

1. Summary of findings addressed
2. Why the changes matter
3. List of files changed
4. Any assumptions made
5. Any follow-up manual work still required

### Branch Naming

`actionpin/fix/<repo-id>/<timestamp-or-short-hash>`

### Auto-Fix Safety Rules

1. Only apply fixes with deterministic output
2. Never auto-fix if the patch requires semantic knowledge of the deployment pipeline
3. Preserve comments when possible
4. Preserve formatting as much as possible

---

## 15. Policy Model

### Org-Level Policy

Fields:

1. enabled rules
2. severity per rule
3. blocking vs advisory mode
4. auto-fix enabled rules
5. digest recipients

### Repo Override

Fields:

1. rule disabled override
2. severity override
3. blocking override
4. mute specific fingerprints or workflow paths

### Default Policy

Default org policy should:

1. enable all MVP rules
2. make unpinned actions and risky `pull_request_target` high severity
3. keep most rules advisory initially
4. block only critical findings in PR checks by default

---

## 16. Technical Architecture

### High-Level Architecture

ActionPin is a monorepo SaaS with separate web, API, worker, and shared packages.

```mermaid
flowchart LR
  GH["GitHub App + GitHub Webhooks"] --> API["Hono API on Bun"]
  API --> REDIS["Redis"]
  API --> DB["Postgres"]
  API --> QUEUE["BullMQ Queues"]
  QUEUE --> WORKER["BullMQ Workers on Bun"]
  WORKER --> GHAPI["GitHub REST/GraphQL APIs"]
  WORKER --> DB
  WORKER --> REDIS
  WEB["Next.js Dashboard"] --> API
  WEB --> DB
  STRIPE["Stripe"] --> API
  RESEND["Resend"] --> API
```

### Architecture Decisions

1. Keep the product as a modular monorepo, not microservices
2. Separate webhook/API concerns from long-running jobs
3. Keep scanning logic inside a shared rules engine package
4. Keep all core logic in TypeScript

---

## 17. Required Tech Stack

### Frontend

1. Next.js 16 App Router
2. React 19
3. TypeScript
4. Tailwind CSS
5. shadcn/ui components
6. TanStack Query for client-side async state where needed
7. Jotai only if small shared client state is required

### API

1. Hono
2. Bun runtime
3. Zod for validation
4. Octokit for GitHub integrations

### Jobs and Queueing

1. BullMQ
2. Redis

### Database

1. PostgreSQL
2. Drizzle ORM
3. Drizzle migrations

### Billing and Email

1. Stripe
2. Resend

### Observability

1. Sentry
2. PostHog
3. OpenTelemetry for API and worker traces where practical

### Infra

1. Vercel for Next.js web
2. Fly.io, Railway, or Render for Bun API and workers
3. Managed Redis
4. Managed Postgres

### Repo and Package Management

The current repository already uses `pnpm` and a Turbo monorepo. Preserve that unless the repo is intentionally migrated.

Implementation requirement:

1. Use `pnpm` for package management in this repository
2. Use Bun as the runtime for the Hono API and workers
3. Keep the implementation compatible with a Node fallback if Bun-specific production issues appear

---

## 18. Proposed Monorepo Structure

This is the expected target structure.

```text
ActionPin/
  apps/
    web/                  # Next.js dashboard and marketing site
    api/                  # Hono API service on Bun
    worker/               # BullMQ workers on Bun
  packages/
    db/                   # Drizzle schema, client, migrations
    github/               # GitHub App auth, API helpers, webhook helpers
    rules-engine/         # Scanner core, AST helpers, detection rules, fixes
    queue/                # BullMQ queue definitions and job payload schemas
    types/                # Shared app types, enums, API contracts
    config/               # Shared env parsing and app config
    ui/                   # Shared shadcn/ui package
```

### Package Responsibilities

#### `apps/web`

1. Marketing pages
2. Dashboard UI
3. Install/connect flow
4. Authenticated settings and billing views

#### `apps/api`

1. GitHub webhook endpoint
2. App REST API
3. Auth/session APIs
4. Stripe webhook endpoint

#### `apps/worker`

1. Scan jobs
2. Fix PR jobs
3. Weekly digest jobs
4. Installation sync jobs

#### `packages/db`

1. Drizzle schema
2. DB client
3. Migrations
4. Query helpers

#### `packages/github`

1. GitHub App auth
2. GitHub API wrappers
3. Webhook signature validation
4. Repo and PR helper functions

#### `packages/rules-engine`

1. Workflow loader
2. YAML parser adapter
3. Rule runner
4. Finding formatter
5. Auto-fix patch builders

#### `packages/queue`

1. Queue names
2. Job payload Zod schemas
3. Job producer helpers
4. Queue connection config

---

## 19. Data Model

### Naming Rules

1. Use singular table names or plural consistently; for this project use plural table names
2. Every table must include `id`, `created_at`, `updated_at`
3. Use soft delete only when there is a clear product need; do not add speculative soft delete columns

### Core Tables

#### `users`

Fields:

1. `id`
2. `github_user_id`
3. `email`
4. `name`
5. `avatar_url`
6. `created_at`
7. `updated_at`

#### `organizations`

Fields:

1. `id`
2. `github_account_id`
3. `github_login`
4. `display_name`
5. `plan`
6. `billing_status`
7. `created_at`
8. `updated_at`

#### `organization_memberships`

Fields:

1. `id`
2. `organization_id`
3. `user_id`
4. `role` with values `owner`, `admin`, `viewer`
5. `created_at`
6. `updated_at`

#### `installations`

Fields:

1. `id`
2. `organization_id`
3. `github_installation_id`
4. `github_account_type`
5. `status`
6. `installed_at`
7. `suspended_at`
8. `created_at`
9. `updated_at`

#### `repositories`

Fields:

1. `id`
2. `organization_id`
3. `installation_id`
4. `github_repo_id`
5. `owner_login`
6. `name`
7. `full_name`
8. `default_branch`
9. `is_private`
10. `is_archived`
11. `is_disabled`
12. `last_synced_at`
13. `created_at`
14. `updated_at`

#### `workflows`

Fields:

1. `id`
2. `repository_id`
3. `path`
4. `latest_blob_sha`
5. `latest_commit_sha`
6. `last_scanned_at`
7. `created_at`
8. `updated_at`

#### `scans`

Fields:

1. `id`
2. `repository_id`
3. `trigger_type` with values `installation`, `manual`, `push`, `pull_request`, `scheduled`
4. `status` with values `queued`, `running`, `succeeded`, `failed`
5. `github_event_id`
6. `head_sha`
7. `started_at`
8. `completed_at`
9. `error_message`
10. `created_at`
11. `updated_at`

#### `findings`

Fields:

1. `id`
2. `repository_id`
3. `workflow_id`
4. `scan_id`
5. `rule_key`
6. `severity` with values `low`, `medium`, `high`, `critical`
7. `status` with values `open`, `fixed`, `muted`, `obsolete`
8. `fingerprint`
9. `title`
10. `summary`
11. `details_markdown`
12. `file_path`
13. `line_start`
14. `line_end`
15. `autofix_supported`
16. `autofix_state`
17. `first_seen_at`
18. `last_seen_at`
19. `created_at`
20. `updated_at`

#### `fix_pull_requests`

Fields:

1. `id`
2. `repository_id`
3. `github_pr_number`
4. `github_pr_url`
5. `branch_name`
6. `status` with values `open`, `merged`, `closed`, `failed`
7. `created_by_user_id`
8. `created_at`
9. `updated_at`

#### `fix_pull_request_findings`

Fields:

1. `id`
2. `fix_pull_request_id`
3. `finding_id`
4. `created_at`
5. `updated_at`

#### `org_policies`

Fields:

1. `id`
2. `organization_id`
3. `policy_json`
4. `created_at`
5. `updated_at`

#### `repo_policy_overrides`

Fields:

1. `id`
2. `repository_id`
3. `override_json`
4. `created_at`
5. `updated_at`

#### `activity_logs`

Fields:

1. `id`
2. `organization_id`
3. `repository_id` nullable
4. `actor_type`
5. `actor_id`
6. `event_type`
7. `metadata_json`
8. `created_at`
9. `updated_at`

#### `subscriptions`

Fields:

1. `id`
2. `organization_id`
3. `stripe_customer_id`
4. `stripe_subscription_id`
5. `plan`
6. `status`
7. `current_period_end`
8. `created_at`
9. `updated_at`

### Indexing Requirements

1. Unique index on `organizations.github_account_id`
2. Unique index on `installations.github_installation_id`
3. Unique index on `repositories.github_repo_id`
4. Unique composite index on `workflows.repository_id + path`
5. Unique composite index on `findings.repository_id + fingerprint`
6. Index on `findings.repository_id + status + severity`
7. Index on `scans.repository_id + created_at`
8. Index on `activity_logs.organization_id + created_at`

---

## 20. API Specification

All request and response payloads must be validated with Zod.

### Authentication Model

1. Dashboard user logs in with GitHub OAuth
2. Session is established for the web app
3. API checks session membership against organization access

### Public Endpoints

#### `GET /health`

Returns service health status.

#### `POST /webhooks/github`

Receives GitHub App webhooks.

Requirements:

1. Verify webhook signature
2. Validate event type
3. Persist event metadata where needed
4. Enqueue jobs idempotently
5. Return quickly without doing scan work inline

#### `POST /webhooks/stripe`

Receives Stripe webhooks.

### Authenticated App Endpoints

#### `GET /api/me`

Returns current user and accessible organizations.

#### `GET /api/orgs`

Returns organizations the user can access.

#### `GET /api/orgs/:orgId`

Returns org summary.

Response must include:

1. plan
2. billing status
3. risk score
4. repo counts
5. findings summary

#### `GET /api/orgs/:orgId/repos`

Returns paginated repo list.

Filters:

1. search
2. risk level
3. archived state
4. scan status

#### `GET /api/repos/:repoId`

Returns repo detail summary.

#### `GET /api/repos/:repoId/findings`

Returns paginated findings.

Filters:

1. status
2. severity
3. rule key
4. autofix supported

#### `POST /api/repos/:repoId/scan`

Enqueues a manual scan.

#### `POST /api/findings/:findingId/create-fix-pr`

Creates a fix PR for a single eligible finding or grouped findings as applicable.

#### `GET /api/orgs/:orgId/policy`

Returns org policy.

#### `PUT /api/orgs/:orgId/policy`

Updates org policy.

#### `PUT /api/repos/:repoId/policy-override`

Updates repo policy override.

#### `GET /api/orgs/:orgId/activity`

Returns recent activity events.

#### `GET /api/orgs/:orgId/billing`

Returns billing summary.

#### `POST /api/orgs/:orgId/billing/checkout`

Creates Stripe checkout session.

---

## 21. Queue and Job Contracts

All queue payloads must be shared through a package and validated with Zod.

### Queue Names

1. `installation.sync`
2. `repo.scan`
3. `pr.scan`
4. `fix-pr.create`
5. `digest.weekly`
6. `repo.rescan.scheduled`

### Job: `installation.sync`

Payload:

1. `installationId`
2. `githubInstallationId`
3. `organizationId`
4. `trigger`

Behavior:

1. Sync repositories
2. Upsert repository metadata
3. Enqueue initial scans for eligible repos

### Job: `repo.scan`

Payload:

1. `repositoryId`
2. `scanId`
3. `installationId`
4. `headSha` optional
5. `triggerType`

Behavior:

1. Fetch default branch workflow files
2. Parse workflows
3. Run rules
4. Persist findings
5. Update scan status

### Job: `pr.scan`

Payload:

1. `repositoryId`
2. `pullRequestNumber`
3. `headSha`
4. `baseSha`
5. `installationId`
6. `changedWorkflowPaths`

Behavior:

1. Fetch changed workflow files from the PR
2. Run rules against changed files
3. Post GitHub check run
4. Fail check if blocking issues are found

### Job: `fix-pr.create`

Payload:

1. `repositoryId`
2. `installationId`
3. `findingIds`
4. `requestedByUserId`

Behavior:

1. Load findings
2. Verify all are eligible for auto-fix
3. Generate patch
4. Create branch and commit
5. Open PR

### Job: `digest.weekly`

Payload:

1. `organizationId`

Behavior:

1. Build weekly summary
2. Send digest email

### BullMQ Requirements

1. Use retries with exponential backoff and jitter
2. Use concurrency limits per worker type
3. Use job deduplication keys where appropriate
4. Use dead-letter behavior or repeated-failure logging for jobs that exceed retry count
5. Do not perform expensive GitHub calls in the webhook request lifecycle

---

## 22. GitHub App Requirements

### Required GitHub App Permissions

Keep permissions minimal. Proposed MVP permissions:

1. Repository contents: read and write
2. Pull requests: read and write
3. Actions: read
4. Metadata: read
5. Checks: read and write
6. Commit statuses: read and write if needed for fallback integration

### Required Webhook Events

1. installation
2. installation_repositories
3. pull_request
4. push
5. repository

### GitHub Integration Behaviors

1. Use installation tokens for repo access
2. Refresh tokens via app auth flow
3. Handle rate limits gracefully
4. Respect archived and disabled repo states
5. Ignore forks for private-plan billing unless explicitly enabled later

---

## 23. Scanner Implementation Requirements

### Parser Requirements

1. Parse workflow YAML into a structured model
2. Preserve enough source mapping to reference line numbers if available
3. Distinguish workflow-level and job-level `permissions`
4. Identify events, jobs, steps, env usage, and action references

### Finding Fingerprint Requirements

Fingerprint should be stable across rescans for the same issue.

Fingerprint inputs should include:

1. repository id
2. workflow path
3. rule key
4. normalized offending node location or semantic key

Do not use volatile values like timestamps.

### Severity Model

Allowed severities:

1. low
2. medium
3. high
4. critical

### Status Model

Allowed finding statuses:

1. open
2. fixed
3. muted
4. obsolete

Rules for state transitions:

1. If a fingerprint disappears on a later scan, mark it `obsolete`
2. If it disappears due to an ActionPin fix PR merge, mark it `fixed`
3. If user mutes it, retain mute until policy changes or workflow path changes materially

---

## 24. Remediation Engine Requirements

### Patch Generation

1. Patch only targeted files
2. Change as little YAML as possible
3. Avoid broad reformatting
4. Preserve comments where practical

### Supported Auto-Fix Types

#### Type A: Pin Third-Party Action Refs

1. Resolve current tag to commit SHA
2. Replace `uses: owner/repo@vX` with `uses: owner/repo@<full_sha>`

#### Type B: Add Explicit Minimal Permissions

1. Add a workflow-level `permissions` block
2. Use `contents: read` or other minimal scope template as appropriate

#### Type C: Reduce Overbroad Permissions

1. Replace `write-all` or obvious broad settings with least-privilege alternatives when deterministic

### Unsupported Auto-Fix Types

1. `pull_request_target` redesign
2. OIDC migration from static credentials
3. shell quoting/injection rewrites
4. trust modeling for third-party actions in deploy jobs

---

## 25. Security Requirements

### Application Security

1. Verify all inbound webhooks
2. Encrypt sensitive tokens or secrets at rest
3. Parse env vars through a typed config package
4. Log admin actions in the activity log
5. Enforce org membership authorization for all org-scoped APIs

### Product Safety

1. Never auto-merge fix PRs in MVP
2. Never auto-fix ambiguous findings
3. Never mutate unrelated files
4. Never execute repository code locally during scan in MVP
5. Scanner must be static-analysis only in MVP

### Abuse Prevention

1. Rate limit manual scan endpoints
2. Prevent duplicate fix PR floods
3. Gate private repo scanning by active plan

---

## 26. Observability Requirements

### Logging

Structured logs for:

1. webhook receipt
2. queue enqueue/dequeue
3. GitHub API calls
4. scan execution
5. finding persistence
6. PR creation
7. email send outcomes

### Metrics

1. webhook count by event type
2. scan job success/failure rate
3. average scan duration
4. findings by rule
5. fix PR creation rate
6. fix PR merge rate

### Error Monitoring

1. Capture API and worker exceptions in Sentry
2. Attach repo id, org id, installation id, and job id context when available

---

## 27. Environment Variables

All services must use explicit env parsing.

### Shared

1. `NODE_ENV`
2. `APP_URL`
3. `DATABASE_URL`
4. `REDIS_URL`

### GitHub App

1. `GITHUB_APP_ID`
2. `GITHUB_APP_CLIENT_ID`
3. `GITHUB_APP_CLIENT_SECRET`
4. `GITHUB_APP_PRIVATE_KEY`
5. `GITHUB_WEBHOOK_SECRET`

### Auth

1. `GITHUB_OAUTH_CLIENT_ID`
2. `GITHUB_OAUTH_CLIENT_SECRET`
3. `SESSION_SECRET`

### Billing and Email

1. `STRIPE_SECRET_KEY`
2. `STRIPE_WEBHOOK_SECRET`
3. `RESEND_API_KEY`
4. `EMAIL_FROM`

### Observability

1. `SENTRY_DSN`
2. `POSTHOG_KEY`
3. `POSTHOG_HOST`

---

## 28. Deployment Requirements

### Web

1. Deploy `apps/web` on Vercel
2. Use server-side rendering where appropriate for dashboard pages

### API

1. Deploy `apps/api` as a long-running Hono service on Bun
2. Expose webhook endpoints publicly
3. Ensure low-latency responses for GitHub webhooks

### Worker

1. Deploy `apps/worker` separately
2. Scale worker concurrency independently from API

### Data Services

1. Use managed Postgres
2. Use managed Redis
3. Back up Postgres regularly

---

## 29. Testing Requirements

### Unit Tests

1. Rule detection logic
2. Fingerprint generation
3. Policy resolution
4. Fix patch generation

### Integration Tests

1. GitHub webhook signature verification
2. installation sync flow
3. repo scan flow
4. PR scan check creation
5. fix PR creation flow

### End-to-End Tests

1. Install flow
2. manual scan from dashboard
3. create fix PR from finding

### Non-Functional Validation

1. Retry handling for transient GitHub API errors
2. Idempotency for repeated webhook delivery
3. Queue handling under burst load

---

## 30. AI Agent Implementation Guidance

This section is explicit guidance for an AI coding agent building the app.

### Constraints

1. Build only the MVP defined here
2. Do not introduce speculative features
3. Keep the architecture modular but not over-abstracted
4. Prefer shared TypeScript types and Zod schemas across services

### Sequence To Build

#### Phase 1: Foundation

1. Set up `apps/api` Hono service
2. Set up `apps/worker`
3. Add shared `packages/db`, `packages/github`, `packages/queue`, `packages/rules-engine`, `packages/types`
4. Configure Postgres and Redis

#### Phase 2: GitHub Integration

1. Implement GitHub App auth helpers
2. Implement webhook endpoint with signature verification
3. Implement installation sync job
4. Sync repositories into the database

#### Phase 3: Scanner

1. Implement workflow loader
2. Implement YAML parser adapter
3. Implement finding model and persistence
4. Implement first rules:
   1. unpinned actions
   2. missing explicit permissions
   3. overbroad permissions
   4. risky `pull_request_target`

#### Phase 4: Dashboard

1. Build org overview page
2. Build repo list and repo detail
3. Build findings list/detail
4. Build manual scan action

#### Phase 5: PR Checks and Fix PRs

1. Implement PR webhook handling
2. Implement `pr.scan`
3. Implement GitHub check runs
4. Implement fix PR patch generation for supported rules

#### Phase 6: Billing and Digests

1. Add Stripe integration
2. Add plan gating
3. Add weekly digest job and email

### Coding Guidelines For The Agent

1. Make surgical changes
2. Keep rules isolated and testable
3. Do not hide assumptions
4. Prefer boring, explicit code over clever abstractions
5. Every changed line should trace back to a requirement in this PRD

---

## 31. Milestones

### Milestone 1: First Scan

Definition of done:

1. GitHub App installs successfully
2. Initial repo sync works
3. Manual repo scan works
4. Findings appear in the DB

### Milestone 2: Usable Dashboard

Definition of done:

1. Org overview page works
2. Repo list and finding details are visible
3. Manual scan can be triggered from UI

### Milestone 3: PR Guardrails

Definition of done:

1. Workflow-changing PRs trigger scan jobs
2. GitHub check runs are posted
3. Critical policy violations can fail checks

### Milestone 4: Remediation

Definition of done:

1. Supported findings can generate fix PRs
2. PRs are deterministic and reviewable

### Milestone 5: Commercial Readiness

Definition of done:

1. Billing works
2. Weekly digests work
3. Activity logs and policy settings are live

---

## 32. Acceptance Criteria

The MVP is complete only when all of the following are true:

1. A user can install the GitHub App into an org or user account
2. Repositories are synced and visible in the dashboard
3. At least the first four core rules are implemented and tested
4. Findings are deduplicated correctly across rescans
5. Manual scan works from the UI
6. PR checks work on workflow-related pull requests
7. Fix PR generation works for supported rules
8. Policy settings work at org level
9. Billing gates private repo scanning
10. Weekly digest sends successfully

---

## 33. Risks and Mitigations

### Risk: False Positives

Mitigation:

1. Start with fewer, higher-confidence rules
2. Support mute states
3. Clearly explain detection rationale

### Risk: Auto-Fix Breaks Workflows

Mitigation:

1. Restrict auto-fix to deterministic rule types
2. Never auto-merge
3. Keep patches minimal

### Risk: GitHub API Rate Limits

Mitigation:

1. Queue work
2. Limit concurrency
3. Re-scan only changed workflow files for PRs

### Risk: Bun Runtime Compatibility

Mitigation:

1. Keep runtime-specific code isolated
2. Avoid unnecessary Bun-only assumptions outside the API/worker bootstraps
3. Keep packages compatible with Node where practical

---

## 34. Open Questions

These are implementation questions that can be decided during build without blocking the MVP:

1. Whether check results should use GitHub Checks only or also commit statuses as fallback
2. Whether the first dashboard charts should be custom or simple summary cards
3. Whether to support batched fix PRs per repo or one finding group per PR by default

Default choices for MVP:

1. Use GitHub Checks
2. Use summary cards, not custom charts
3. Create grouped fix PRs by rule and repo

---

## 35. Final Build Instruction

Build the smallest production-ready version of ActionPin that satisfies this PRD.

Prioritize:

1. GitHub App installation
2. Scanning and findings quality
3. Deterministic fix PRs
4. PR guardrails

Do not prioritize:

1. Visual flourish
2. speculative enterprise features
3. excessive rule count

The moat is not more dashboards. The moat is trustworthy remediation and a clean GitHub-native workflow.
