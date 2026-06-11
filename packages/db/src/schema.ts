import { relations, sql } from "drizzle-orm"
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

export const membershipRoleEnum = pgEnum("membership_role", [
  "owner",
  "admin",
  "viewer",
])
export const installationStatusEnum = pgEnum("installation_status", [
  "active",
  "deleted",
  "suspended",
])
export const planEnum = pgEnum("plan", [
  "free",
  "starter",
  "team",
  "enterprise",
])
export const billingStatusEnum = pgEnum("billing_status", [
  "none",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "inactive",
])
export const scanTriggerEnum = pgEnum("scan_trigger", [
  "installation",
  "manual",
  "push",
  "pull_request",
  "scheduled",
])
export const scanStatusEnum = pgEnum("scan_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
  "skipped",
])
export const severityEnum = pgEnum("severity", [
  "low",
  "medium",
  "high",
  "critical",
])
export const findingStatusEnum = pgEnum("finding_status", [
  "open",
  "fixed",
  "muted",
  "obsolete",
])
export const fixPullRequestStatusEnum = pgEnum("fix_pull_request_status", [
  "open",
  "merged",
  "closed",
  "failed",
])
export const remediationRunStatusEnum = pgEnum("remediation_run_status", [
  "queued",
  "running",
  "succeeded",
  "partial",
  "failed",
  "skipped",
  "blocked",
])
export const remediationRunScopeEnum = pgEnum("remediation_run_scope", [
  "repository",
  "organization",
])
export const aiArtifactTypeEnum = pgEnum("ai_artifact_type", [
  "finding_explainer",
  "remediation_plan",
  "assisted_remediation",
  "pr_review_summary",
  "weekly_digest_summary",
  "policy_recommendation",
])
export const aiArtifactStatusEnum = pgEnum("ai_artifact_status", [
  "pending",
  "ready",
  "failed",
  "stale",
])

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}

export const authUsers = pgTable("auth_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
  },
  (table) => [index("auth_sessions_user_id_idx").on(table.userId)]
)

export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("auth_accounts_user_id_idx").on(table.userId)]
)

export const authVerifications = pgTable(
  "auth_verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("auth_verifications_identifier_idx").on(table.identifier)]
)

export const authSchema = {
  user: authUsers,
  session: authSessions,
  account: authAccounts,
  verification: authVerifications,
}

export const users = pgTable("users", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  githubUserId: bigint("github_user_id", { mode: "number" }).notNull().unique(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  ...timestamps,
})

export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    githubAccountId: bigint("github_account_id", { mode: "number" }).notNull(),
    githubLogin: text("github_login").notNull(),
    displayName: text("display_name").notNull(),
    plan: planEnum("plan").notNull().default("free"),
    billingStatus: billingStatusEnum("billing_status")
      .notNull()
      .default("none"),
    aiPrivateRepoOptIn: boolean("ai_private_repo_opt_in")
      .notNull()
      .default(false),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("organizations_github_account_id_idx").on(
      table.githubAccountId
    ),
  ]
)

export const organizationMemberships = pgTable("organization_memberships", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  role: membershipRoleEnum("role").notNull(),
  ...timestamps,
})

export const installations = pgTable(
  "installations",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    githubInstallationId: bigint("github_installation_id", {
      mode: "number",
    }).notNull(),
    githubAccountType: text("github_account_type").notNull(),
    status: installationStatusEnum("status").notNull().default("active"),
    installedAt: timestamp("installed_at", { withTimezone: true }).notNull(),
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("installations_github_installation_id_idx").on(
      table.githubInstallationId
    ),
  ]
)

export const repositories = pgTable(
  "repositories",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    installationId: uuid("installation_id")
      .notNull()
      .references(() => installations.id),
    githubRepoId: bigint("github_repo_id", { mode: "number" }).notNull(),
    ownerLogin: text("owner_login").notNull(),
    name: text("name").notNull(),
    fullName: text("full_name").notNull(),
    defaultBranch: text("default_branch").notNull(),
    isPrivate: boolean("is_private").notNull().default(false),
    isArchived: boolean("is_archived").notNull().default(false),
    isDisabled: boolean("is_disabled").notNull().default(false),
    scanEnabled: boolean("scan_enabled").notNull().default(false),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("repositories_github_repo_id_idx").on(table.githubRepoId),
  ]
)

export const workflows = pgTable(
  "workflows",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    repositoryId: uuid("repository_id")
      .notNull()
      .references(() => repositories.id),
    path: text("path").notNull(),
    latestBlobSha: text("latest_blob_sha"),
    latestCommitSha: text("latest_commit_sha"),
    lastScannedAt: timestamp("last_scanned_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("workflows_repository_id_path_idx").on(
      table.repositoryId,
      table.path
    ),
  ]
)

export const scans = pgTable(
  "scans",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    repositoryId: uuid("repository_id")
      .notNull()
      .references(() => repositories.id),
    triggerType: scanTriggerEnum("trigger_type").notNull(),
    status: scanStatusEnum("status").notNull().default("queued"),
    githubEventId: text("github_event_id"),
    headSha: text("head_sha"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    errorMessage: text("error_message"),
    ...timestamps,
  },
  (table) => [
    index("scans_repository_id_created_at_idx").on(
      table.repositoryId,
      table.createdAt
    ),
  ]
)

export const findings = pgTable(
  "findings",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    repositoryId: uuid("repository_id")
      .notNull()
      .references(() => repositories.id),
    workflowId: uuid("workflow_id").references(() => workflows.id),
    scanId: uuid("scan_id").references(() => scans.id),
    ruleKey: text("rule_key").notNull(),
    severity: severityEnum("severity").notNull(),
    status: findingStatusEnum("status").notNull().default("open"),
    fingerprint: text("fingerprint").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    detailsMarkdown: text("details_markdown").notNull(),
    filePath: text("file_path").notNull(),
    lineStart: integer("line_start"),
    lineEnd: integer("line_end"),
    autofixSupported: boolean("autofix_supported").notNull().default(false),
    autofixState: text("autofix_state"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("findings_repository_id_fingerprint_idx").on(
      table.repositoryId,
      table.fingerprint
    ),
    index("findings_repository_id_status_severity_idx").on(
      table.repositoryId,
      table.status,
      table.severity
    ),
  ]
)

export const fixPullRequests = pgTable("fix_pull_requests", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  repositoryId: uuid("repository_id")
    .notNull()
    .references(() => repositories.id),
  githubPrNumber: integer("github_pr_number").notNull(),
  githubPrUrl: text("github_pr_url").notNull(),
  branchName: text("branch_name").notNull(),
  status: fixPullRequestStatusEnum("status").notNull().default("open"),
  createdByUserId: uuid("created_by_user_id").references(() => users.id),
  ...timestamps,
})

export const fixPullRequestFindings = pgTable("fix_pull_request_findings", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  fixPullRequestId: uuid("fix_pull_request_id")
    .notNull()
    .references(() => fixPullRequests.id),
  findingId: uuid("finding_id")
    .notNull()
    .references(() => findings.id),
  ...timestamps,
})

export const remediationRuns = pgTable(
  "remediation_runs",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    repositoryId: uuid("repository_id").references(() => repositories.id),
    requestedByUserId: uuid("requested_by_user_id").references(() => users.id),
    scope: remediationRunScopeEnum("scope").notNull(),
    status: remediationRunStatusEnum("status").notNull().default("queued"),
    summaryJson: jsonb("summary_json")
      .notNull()
      .default(sql`'{}'::jsonb`),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("remediation_runs_organization_created_at_idx").on(
      table.organizationId,
      table.createdAt
    ),
    index("remediation_runs_repository_status_idx").on(
      table.repositoryId,
      table.status
    ),
  ]
)

export const remediationRunFindings = pgTable(
  "remediation_run_findings",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    remediationRunId: uuid("remediation_run_id")
      .notNull()
      .references(() => remediationRuns.id),
    findingId: uuid("finding_id")
      .notNull()
      .references(() => findings.id),
    result: text("result").notNull().default("queued"),
    metadataJson: jsonb("metadata_json")
      .notNull()
      .default(sql`'{}'::jsonb`),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("remediation_run_findings_run_finding_idx").on(
      table.remediationRunId,
      table.findingId
    ),
  ]
)

export const orgPolicies = pgTable("org_policies", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  policyJson: jsonb("policy_json").notNull(),
  ...timestamps,
})

export const repoPolicyOverrides = pgTable("repo_policy_overrides", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  repositoryId: uuid("repository_id")
    .notNull()
    .references(() => repositories.id),
  overrideJson: jsonb("override_json").notNull(),
  ...timestamps,
})

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    repositoryId: uuid("repository_id").references(() => repositories.id),
    actorType: text("actor_type").notNull(),
    actorId: text("actor_id").notNull(),
    eventType: text("event_type").notNull(),
    metadataJson: jsonb("metadata_json").notNull(),
    ...timestamps,
  },
  (table) => [
    index("activity_logs_organization_id_created_at_idx").on(
      table.organizationId,
      table.createdAt
    ),
  ]
)

export const aiArtifacts = pgTable(
  "ai_artifacts",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    repositoryId: uuid("repository_id").references(() => repositories.id),
    findingId: uuid("finding_id").references(() => findings.id),
    artifactType: aiArtifactTypeEnum("artifact_type").notNull(),
    sourceKey: text("source_key").notNull(),
    inputHash: text("input_hash").notNull(),
    status: aiArtifactStatusEnum("status").notNull().default("pending"),
    title: text("title"),
    summary: text("summary"),
    contentMarkdown: text("content_markdown"),
    structuredJson: jsonb("structured_json").notNull(),
    model: text("model"),
    lastError: text("last_error"),
    generatedAt: timestamp("generated_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("ai_artifacts_type_source_key_idx").on(
      table.artifactType,
      table.sourceKey
    ),
    index("ai_artifacts_organization_type_idx").on(
      table.organizationId,
      table.artifactType
    ),
  ]
)

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    stripeCustomerId: text("stripe_customer_id").notNull(),
    stripeSubscriptionId: text("stripe_subscription_id").notNull(),
    stripeProductId: text("stripe_product_id"),
    stripePriceId: text("stripe_price_id"),
    plan: planEnum("plan").notNull(),
    status: billingStatusEnum("status").notNull(),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    cancelAt: timestamp("cancel_at", {
      withTimezone: true,
    }),
    currentPeriodEnd: timestamp("current_period_end", {
      withTimezone: true,
    }).notNull(),
    lastStripeEventCreatedAt: timestamp("last_stripe_event_created_at", {
      withTimezone: true,
    }),
    ...timestamps,
  },
  (table) => [
    index("subscriptions_organization_status_idx").on(
      table.organizationId,
      table.status,
      table.currentPeriodEnd
    ),
    uniqueIndex("subscriptions_stripe_subscription_id_idx").on(
      table.stripeSubscriptionId
    ),
  ]
)

export const billingEmailEvents = pgTable(
  "billing_email_events",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    stripeSubscriptionId: text("stripe_subscription_id").notNull(),
    eventType: text("event_type").notNull(),
    sentTo: text("sent_to").notNull(),
    status: text("status").notNull().default("pending"),
    errorMessage: text("error_message"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("billing_email_events_subscription_type_idx").on(
      table.stripeSubscriptionId,
      table.eventType
    ),
    index("billing_email_events_organization_idx").on(table.organizationId),
  ]
)

export const stripeWebhookEvents = pgTable("stripe_webhook_events", {
  id: text("id").primaryKey(),
  eventType: text("event_type").notNull(),
  stripeCreatedAt: timestamp("stripe_created_at", {
    withTimezone: true,
  }).notNull(),
  processedAt: timestamp("processed_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
  ...timestamps,
})

export const organizationsRelations = relations(organizations, ({ many }) => ({
  repositories: many(repositories),
  installations: many(installations),
  memberships: many(organizationMemberships),
  aiArtifacts: many(aiArtifacts),
}))

export const repositoriesRelations = relations(
  repositories,
  ({ many, one }) => ({
    organization: one(organizations, {
      fields: [repositories.organizationId],
      references: [organizations.id],
    }),
    workflows: many(workflows),
    scans: many(scans),
    findings: many(findings),
    aiArtifacts: many(aiArtifacts),
  })
)

export const aiArtifactsRelations = relations(aiArtifacts, ({ one }) => ({
  organization: one(organizations, {
    fields: [aiArtifacts.organizationId],
    references: [organizations.id],
  }),
  repository: one(repositories, {
    fields: [aiArtifacts.repositoryId],
    references: [repositories.id],
  }),
  finding: one(findings, {
    fields: [aiArtifacts.findingId],
    references: [findings.id],
  }),
}))
