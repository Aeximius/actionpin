import {
  aiArtifacts,
  activityLogs,
  and,
  asc,
  authAccounts,
  createDb,
  desc,
  eq,
  findings as dbFindings,
  fixPullRequests,
  inArray,
  installations,
  organizationMemberships,
  organizations,
  orgPolicies,
  or,
  remediationRuns,
  repositories,
  scans,
  sql,
  stripeWebhookEvents,
  subscriptions,
  users,
  workflows,
} from "@workspace/db"
import Stripe from "stripe"
import {
  chooseCanonicalSubscriptionState,
  getStripeSubscriptionSyncInput,
  isStripeEventStale,
  readStripeId,
} from "@workspace/billing"
import {
  buildAiSourceKey,
  evaluateAiAvailability,
  hashAiInput,
} from "@workspace/ai"
import {
  createAppOctokit,
  createInstallationOctokit,
  isWorkflowPath,
  type GitHubAppConfig,
} from "@workspace/github"
import {
  createActionPinQueues,
  queueJobId,
  repoScanJobId,
  type FixPrCreatePayload,
  type RemediationRunPayload,
  type RepoScanPayload,
  upsertWeeklyDigestSchedule,
} from "@workspace/queue"
import {
  type AiArtifactView,
  type AiAvailability,
  type AiArtifactType,
  type BillingPlan,
  type BillingStatus,
  defaultOrgPolicy,
  isFeatureEnabledForPlan,
  mvpRuleKeys,
  orgPolicySchema,
  planLimits,
  type RuleKey,
  type RulePolicy,
  ruleKeySchema,
  selectPlanEligibleRepositories,
} from "@workspace/types"

import {
  buildActivityLogEntry,
  buildDashboardOrgSummary,
  buildRepositorySummary,
  buildWorkflowFinding,
  emptySeverityCounts,
} from "./data-mappers"
import {
  fetchGitHubUserOrganizations,
  fetchGitHubUserProfile,
  type GitHubUserProfile,
} from "./github-user"

type AppDbGlobal = typeof globalThis & {
  actionPinAppDb?: ReturnType<typeof createDb>
  actionPinStripe?: Stripe
}

type AppDb = ReturnType<typeof getAppDb>
type AppTransaction = Parameters<Parameters<AppDb["transaction"]>[0]>[0]
type AppDbExecutor = AppDb | AppTransaction

type MembershipRole = "owner" | "admin" | "viewer"

type CurrentOrganization = {
  id: string
  githubLogin: string
  displayName: string
  membershipRole: MembershipRole
  plan: BillingPlan
  billingStatus: BillingStatus
  aiPrivateRepoOptIn: boolean
}

type Severity = "low" | "medium" | "high" | "critical"

type CompletedInstallation = {
  organizationId: string
  installationId: string
  repositoryCount: number
}

type BillingPayment = {
  id: string
  date: string
  description: string
  amount: string
  status: "paid" | "failed" | "open" | "void" | "uncollectible" | "draft"
  invoiceUrl: string | null
}

type BillingPaymentHistory = {
  isAvailable: boolean
  payments: BillingPayment[]
}

type GitHubInstallationCandidate = {
  id: number
  created_at: string
  updated_at: string
  suspended_at: string | null
}

export class BillingAuthorizationError extends Error {
  constructor() {
    super("Only workspace owners and admins can manage billing")
    this.name = "BillingAuthorizationError"
  }
}

export function isBillingManagerRole(role: MembershipRole) {
  return role === "owner" || role === "admin"
}

export function shouldUseBillingPortalForCheckout(status: BillingStatus) {
  return ["active", "trialing", "past_due"].includes(status)
}

function getRequiredEnv(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

function getRequiredEnvWithFallback(primaryName: string, fallbackName: string) {
  return process.env[primaryName] ?? getRequiredEnv(fallbackName)
}

function getAppDb() {
  const globalForDb = globalThis as AppDbGlobal

  globalForDb.actionPinAppDb ??= createDb(getRequiredEnv("DATABASE_URL"))
  return globalForDb.actionPinAppDb.db
}

function getStripeClient() {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY

  if (!stripeSecretKey) {
    return null
  }

  const globalForStripe = globalThis as AppDbGlobal
  globalForStripe.actionPinStripe ??= new Stripe(stripeSecretKey)

  return globalForStripe.actionPinStripe
}

function getAppUrl() {
  return process.env.APP_URL ?? "http://localhost:3000"
}

function getGitHubAppConfig(): GitHubAppConfig {
  return {
    appId: getRequiredEnv("GITHUB_APP_ID"),
    clientId: getRequiredEnvWithFallback(
      "GITHUB_APP_CLIENT_ID",
      "GITHUB_OAUTH_CLIENT_ID"
    ),
    clientSecret: getRequiredEnvWithFallback(
      "GITHUB_APP_CLIENT_SECRET",
      "GITHUB_OAUTH_CLIENT_SECRET"
    ),
    privateKey: getRequiredEnv("GITHUB_APP_PRIVATE_KEY"),
  }
}

export async function getDashboardData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const [
    repositoryRows,
    findingsBySeverity,
    newFindingsThisWeek,
    openFixPrCount,
  ] = await Promise.all([
    getOrganizationRepositories(organization.id),
    getOrganizationFindingSeverityCounts(organization.id),
    getNewFindingsThisWeekCount(organization.id),
    getOpenFixPrCount(organization.id),
  ])

  const orgSummary = buildDashboardOrgSummary({
    organization,
    repoCount: repositoryRows.length,
    privateRepoCount: repositoryRows.filter(
      (repository) => repository.isPrivate
    ).length,
    findingsBySeverity,
    newFindingsThisWeek,
    openFixPrCount,
  })

  const [findings, activity] = await Promise.all([
    getOrganizationFindings(organization.id, 8),
    getOrganizationActivity(organization.id, 8),
  ])

  return {
    orgSummary,
    findings,
    activity,
  }
}

export async function getShellData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [[domainUser], [activeInstallation]] = await Promise.all([
    db
      .select({
        name: users.name,
        email: users.email,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .where(eq(users.email, userEmail))
      .limit(1),
    db
      .select({ id: installations.id })
      .from(installations)
      .where(
        and(
          eq(installations.organizationId, organization.id),
          eq(installations.status, "active")
        )
      )
      .limit(1),
  ])

  return {
    user: {
      name: domainUser?.name ?? userEmail,
      email: domainUser?.email ?? userEmail,
      avatarUrl: domainUser?.avatarUrl ?? null,
    },
    organization: {
      displayName: organization.displayName,
      plan: organization.plan,
      billingStatus: organization.billingStatus,
    },
    hasActiveInstallation: Boolean(activeInstallation),
  }
}

export async function getRepositoriesData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  return {
    repositories: await getRepositorySummaries(organization.id),
  }
}

export async function getFindingsData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  return {
    findings: await getOrganizationFindings(organization.id),
  }
}

export async function getActivityData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  return {
    activity: await getOrganizationActivity(organization.id, 50),
  }
}

export async function getPolicyData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [policyRow] = await db
    .select({ policyJson: orgPolicies.policyJson })
    .from(orgPolicies)
    .where(eq(orgPolicies.organizationId, organization.id))
    .orderBy(desc(orgPolicies.updatedAt))
    .limit(1)

  if (!policyRow) {
    return defaultOrgPolicy
  }

  return orgPolicySchema.parse(policyRow.policyJson)
}

export async function getPolicyPageData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const [policy, policyRecommendation] = await Promise.all([
    getPolicyData(userEmail),
    getLatestAiArtifactView({
      organizationId: organization.id,
      artifactType: "policy_recommendation",
      availability: evaluateOrganizationAiAvailability(organization),
    }),
  ])

  if (!policy) {
    return null
  }

  return {
    policy,
    policyRecommendation,
    aiSettings: {
      aiPrivateRepoOptIn: organization.aiPrivateRepoOptIn,
      availability: evaluateOrganizationAiAvailability(organization),
    },
  }
}

export async function getOnboardingData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  return {
    policyRecommendation: await getLatestAiArtifactView({
      organizationId: organization.id,
      artifactType: "policy_recommendation",
      availability: evaluateOrganizationAiAvailability(organization),
    }),
    aiSettings: {
      aiPrivateRepoOptIn: organization.aiPrivateRepoOptIn,
      availability: evaluateOrganizationAiAvailability(organization),
    },
  }
}

export async function hasCurrentOrganization(userEmail: string) {
  return (await getCurrentOrganization(userEmail)) !== null
}

export async function completeGitHubInstallation({
  authUserId,
  fallbackEmail,
  fallbackName,
  fallbackAvatarUrl,
  githubUser,
  githubInstallationId,
}: {
  authUserId: string
  fallbackEmail: string
  fallbackName: string
  fallbackAvatarUrl: string | null | undefined
  githubUser: GitHubUserProfile
  githubInstallationId: number
}): Promise<CompletedInstallation> {
  const db = getAppDb()
  const appConfig = getGitHubAppConfig()
  const appOctokit = createAppOctokit({ appConfig })
  const [{ data: installation }, installationOctokit] = await Promise.all([
    appOctokit.request("GET /app/installations/{installation_id}", {
      installation_id: githubInstallationId,
    }),
    Promise.resolve(
      createInstallationOctokit({
        appConfig,
        installationId: githubInstallationId,
      })
    ),
  ])
  const account = installation.account

  if (!account) {
    throw new Error("GitHub installation is missing an account")
  }

  const accountLogin = "login" in account ? account.login : account.slug
  const accountDisplayName =
    "name" in account && account.name ? account.name : accountLogin

  const [domainUser] = await db
    .insert(users)
    .values({
      githubUserId: githubUser.id,
      email: githubUser.email ?? fallbackEmail,
      name: githubUser.name ?? fallbackName,
      avatarUrl: githubUser.avatarUrl ?? fallbackAvatarUrl ?? null,
    })
    .onConflictDoUpdate({
      target: users.githubUserId,
      set: {
        email: githubUser.email ?? fallbackEmail,
        name: githubUser.name ?? fallbackName,
        avatarUrl: githubUser.avatarUrl ?? fallbackAvatarUrl ?? null,
        updatedAt: sql`now()`,
      },
    })
    .returning({ id: users.id })

  if (!domainUser) {
    throw new Error("Could not create ActionPin user")
  }

  await db
    .update(authAccounts)
    .set({ accountId: String(githubUser.id), updatedAt: sql`now()` })
    .where(
      and(
        eq(authAccounts.userId, authUserId),
        eq(authAccounts.providerId, "github")
      )
    )

  const [organization] = await db
    .insert(organizations)
    .values({
      githubAccountId: account.id,
      githubLogin: accountLogin,
      displayName: accountDisplayName,
    })
    .onConflictDoUpdate({
      target: organizations.githubAccountId,
      set: {
        githubLogin: accountLogin,
        displayName: accountDisplayName,
        updatedAt: sql`now()`,
      },
    })
    .returning({
      id: organizations.id,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })

  if (!organization) {
    throw new Error("Could not create ActionPin organization")
  }

  const [installationRow] = await db
    .insert(installations)
    .values({
      organizationId: organization.id,
      githubInstallationId,
      githubAccountType: installation.target_type,
      status: "active",
      installedAt: new Date(installation.created_at),
    })
    .onConflictDoUpdate({
      target: installations.githubInstallationId,
      set: {
        organizationId: organization.id,
        githubAccountType: installation.target_type,
        status: "active",
        suspendedAt: null,
        updatedAt: sql`now()`,
      },
    })
    .returning({ id: installations.id })

  if (!installationRow) {
    throw new Error("Could not create ActionPin installation")
  }

  const [existingMembership] = await db
    .select({ id: organizationMemberships.id })
    .from(organizationMemberships)
    .where(
      and(
        eq(organizationMemberships.organizationId, organization.id),
        eq(organizationMemberships.userId, domainUser.id)
      )
    )
    .limit(1)

  if (!existingMembership) {
    await db.insert(organizationMemberships).values({
      organizationId: organization.id,
      userId: domainUser.id,
      role: "owner",
    })
  }

  const [existingPolicy] = await db
    .select({ id: orgPolicies.id })
    .from(orgPolicies)
    .where(eq(orgPolicies.organizationId, organization.id))
    .limit(1)

  if (!existingPolicy) {
    await db.insert(orgPolicies).values({
      organizationId: organization.id,
      policyJson: orgPolicySchema.parse({
        ...defaultOrgPolicy,
        digestRecipients: [githubUser.email ?? fallbackEmail],
      }),
    })
  }

  await enqueueWeeklyDigestSchedule(organization.id)

  const githubRepositories = await installationOctokit.paginate(
    "GET /installation/repositories",
    { per_page: 100 }
  )
  const repositoryRows = await Promise.all(
    githubRepositories.map(async (repository) => {
      const [repositoryRow] = await db
        .insert(repositories)
        .values({
          organizationId: organization.id,
          installationId: installationRow.id,
          githubRepoId: repository.id,
          ownerLogin: repository.owner.login,
          name: repository.name,
          fullName: repository.full_name,
          defaultBranch: repository.default_branch,
          isPrivate: repository.private,
          isArchived: repository.archived,
          isDisabled: repository.disabled,
          lastSyncedAt: sql`now()`,
        })
        .onConflictDoUpdate({
          target: repositories.githubRepoId,
          set: {
            organizationId: organization.id,
            installationId: installationRow.id,
            ownerLogin: repository.owner.login,
            name: repository.name,
            fullName: repository.full_name,
            defaultBranch: repository.default_branch,
            isPrivate: repository.private,
            isArchived: repository.archived,
            isDisabled: repository.disabled,
            lastSyncedAt: sql`now()`,
            updatedAt: sql`now()`,
          },
        })
        .returning({
          id: repositories.id,
          installationId: repositories.installationId,
          ownerLogin: repositories.ownerLogin,
          name: repositories.name,
          fullName: repositories.fullName,
          defaultBranch: repositories.defaultBranch,
          isPrivate: repositories.isPrivate,
          isArchived: repositories.isArchived,
          isDisabled: repositories.isDisabled,
          scanEnabled: repositories.scanEnabled,
        })

      return repositoryRow
    })
  )

  const syncedRepositoryRows = repositoryRows.filter(
    (repository): repository is NonNullable<typeof repository> =>
      repository !== undefined
  )
  const activeRepositoryRows = syncedRepositoryRows
    .filter((repository) => !repository.isArchived && !repository.isDisabled)
    .sort((left, right) => left.fullName.localeCompare(right.fullName))
  const planSelection = selectPlanEligibleRepositories({
    plan: organization.plan,
    billingStatus: organization.billingStatus,
    repositories: activeRepositoryRows,
  })
  await updateRepositoryScanEntitlements({
    organizationId: organization.id,
    activeRepositoryIds: activeRepositoryRows.map(
      (repository) => repository.id
    ),
    eligibleRepositoryIds: planSelection.eligibleRepositories.map(
      (repository) => repository.id
    ),
  })

  await Promise.all(
    planSelection.eligibleRepositories.map(async (repository) => {
      try {
        await syncRepositoryWorkflows({
          db,
          installationOctokit,
          repository,
        })
      } catch (error) {
        console.warn(
          "GitHub workflow discovery failed during onboarding sync",
          {
            repository: repository.fullName,
            error: error instanceof Error ? error.message : "Unknown error",
          }
        )
      }
    })
  )

  if (planSelection.eligibleRepositories.length > 0) {
    const repositoriesToScan = await filterRepositoriesWithoutInstallationScan(
      planSelection.eligibleRepositories
    )

    if (repositoriesToScan.length === 0) {
      await db.insert(activityLogs).values({
        organizationId: organization.id,
        actorType: "user",
        actorId: domainUser.id,
        eventType: "installation.synced",
        metadataJson: {
          message: `GitHub App installation re-synced for ${accountLogin}.`,
          repositoryCount: syncedRepositoryRows.length,
          scanCount: 0,
          skippedRepositoryCount: planSelection.ineligibleRepositories.length,
          githubInstallationId,
        },
      })

      return {
        organizationId: organization.id,
        installationId: installationRow.id,
        repositoryCount: syncedRepositoryRows.length,
      }
    }

    const scanRows = await db
      .insert(scans)
      .values(
        repositoriesToScan.map((repository) => ({
          repositoryId: repository.id,
          triggerType: "installation" as const,
          status: "queued" as const,
        }))
      )
      .returning({
        id: scans.id,
        repositoryId: scans.repositoryId,
      })

    await enqueueRepositoryScans(
      scanRows.map((scan) => {
        const repository = planSelection.eligibleRepositories.find(
          (candidate) => candidate.id === scan.repositoryId
        )

        return {
          repositoryId: scan.repositoryId,
          scanId: scan.id,
          installationId: repository?.installationId ?? installationRow.id,
          triggerType: "installation" as const,
        }
      })
    )
  }

  await db.insert(activityLogs).values({
    organizationId: organization.id,
    actorType: "user",
    actorId: domainUser.id,
    eventType: "installation.synced",
    metadataJson: {
      message: `GitHub App installation synced for ${accountLogin}.`,
      repositoryCount: syncedRepositoryRows.length,
      scanCount: planSelection.eligibleRepositories.length,
      skippedRepositoryCount: planSelection.ineligibleRepositories.length,
      githubInstallationId,
    },
  })

  return {
    organizationId: organization.id,
    installationId: installationRow.id,
    repositoryCount: syncedRepositoryRows.length,
  }
}

async function syncRepositoryWorkflows({
  db,
  installationOctokit,
  repository,
}: {
  db: ReturnType<typeof getAppDb>
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: {
    id: string
    ownerLogin: string
    name: string
    fullName: string
    defaultBranch: string
  }
}) {
  const workflowFiles = await listWorkflowFiles({
    installationOctokit,
    repository,
  })

  for (const workflowFile of workflowFiles) {
    await db
      .insert(workflows)
      .values({
        repositoryId: repository.id,
        path: workflowFile.path,
        latestBlobSha: workflowFile.sha,
      })
      .onConflictDoUpdate({
        target: [workflows.repositoryId, workflows.path],
        set: {
          latestBlobSha: workflowFile.sha,
          updatedAt: sql`now()`,
        },
      })
  }

  console.info("GitHub workflow metadata synced", {
    repository: repository.fullName,
    workflowCount: workflowFiles.length,
  })
}

async function listWorkflowFiles({
  installationOctokit,
  repository,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: {
    ownerLogin: string
    name: string
    defaultBranch: string
  }
}) {
  try {
    const { data } = await installationOctokit.rest.repos.getContent({
      owner: repository.ownerLogin,
      repo: repository.name,
      path: ".github/workflows",
      ref: repository.defaultBranch,
    })

    if (!Array.isArray(data)) {
      return []
    }

    return data
      .filter((item) => item.type === "file" && isWorkflowPath(item.path))
      .map((item) => ({
        path: item.path,
        sha: item.sha,
      }))
  } catch (error) {
    if (isOctokitNotFound(error)) {
      return []
    }

    throw error
  }
}

async function enqueueRepositoryScans(scanJobs: RepoScanPayload[]) {
  if (scanJobs.length === 0) {
    return
  }

  if (!process.env.REDIS_URL) {
    console.warn(
      "REDIS_URL is not configured; repository scans remain queued in DB"
    )
    return
  }

  const queues = createActionPinQueues(process.env.REDIS_URL)

  try {
    await Promise.all(
      scanJobs.map((scanJob) =>
        queues.repoScan.add("repo.scan", scanJob, {
          jobId: repoScanJobId(scanJob),
        })
      )
    )
    console.info("Initial repository scan jobs enqueued", {
      scanCount: scanJobs.length,
    })
  } finally {
    await queues.connection.quit()
  }
}

async function enqueueWeeklyDigestSchedule(organizationId: string) {
  if (!process.env.REDIS_URL) {
    console.warn("REDIS_URL is not configured; weekly digest is not scheduled")
    return
  }

  const queues = createActionPinQueues(process.env.REDIS_URL)

  try {
    await upsertWeeklyDigestSchedule({
      digestWeeklyQueue: queues.digestWeekly,
      organizationId,
      pattern: process.env.ACTIONPIN_WEEKLY_DIGEST_CRON,
    })
    console.info("Weekly digest schedule upserted", { organizationId })
  } finally {
    await queues.connection.quit()
  }
}

async function enqueueFixPullRequest(payload: FixPrCreatePayload) {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is required to create remediation PRs")
  }

  const queues = createActionPinQueues(process.env.REDIS_URL)

  try {
    await queues.fixPrCreate.add("fix-pr.create", payload, {
      jobId: queueJobId(
        "fix",
        payload.repositoryId,
        payload.findingIds.join(",")
      ),
    })
    console.info("Fix PR job enqueued", {
      repositoryId: payload.repositoryId,
      findingCount: payload.findingIds.length,
    })
  } finally {
    await queues.connection.quit()
  }
}

async function enqueueRemediationRun(payload: RemediationRunPayload) {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is required to queue safe hardening runs")
  }

  const queues = createActionPinQueues(process.env.REDIS_URL)

  try {
    await queues.remediationRun.add("remediation.run", payload, {
      jobId: queueJobId(
        "remediation-run",
        payload.scope,
        payload.scope === "repository"
          ? payload.repositoryId
          : payload.organizationId,
        payload.remediationRunId
      ),
    })
    console.info("Safe hardening run queued", {
      remediationRunId: payload.remediationRunId,
      scope: payload.scope,
    })
  } finally {
    await queues.connection.quit()
  }
}

async function findActiveRemediationRun({
  organizationId,
  repositoryId,
}: {
  organizationId: string
  repositoryId: string | null
}) {
  const db = getAppDb()
  const conditions = [
    eq(remediationRuns.organizationId, organizationId),
    inArray(remediationRuns.status, ["queued", "running"]),
  ]

  if (repositoryId) {
    conditions.push(
      or(
        eq(remediationRuns.scope, "organization"),
        eq(remediationRuns.repositoryId, repositoryId)
      )!
    )
  }

  const [run] = await db
    .select({ id: remediationRuns.id })
    .from(remediationRuns)
    .where(and(...conditions))
    .orderBy(desc(remediationRuns.createdAt))
    .limit(1)

  return run ?? null
}

async function updateRepositoryScanEntitlements({
  organizationId,
  activeRepositoryIds,
  eligibleRepositoryIds,
}: {
  organizationId: string
  activeRepositoryIds: string[]
  eligibleRepositoryIds: string[]
}) {
  const db = getAppDb()

  if (activeRepositoryIds.length === 0) {
    return
  }

  const eligibleRepositoryIdSet = new Set(eligibleRepositoryIds)
  await Promise.all(
    activeRepositoryIds.map((repositoryId) =>
      db
        .update(repositories)
        .set({
          scanEnabled: eligibleRepositoryIdSet.has(repositoryId),
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(repositories.id, repositoryId),
            eq(repositories.organizationId, organizationId)
          )
        )
    )
  )
}

async function filterRepositoriesWithoutInstallationScan<
  TRepository extends { id: string },
>(repositoryRows: TRepository[]) {
  const db = getAppDb()
  const existingScanRows = await db
    .select({ repositoryId: scans.repositoryId })
    .from(scans)
    .where(
      and(
        inArray(
          scans.repositoryId,
          repositoryRows.map((repository) => repository.id)
        ),
        eq(scans.triggerType, "installation")
      )
    )
  const existingRepositoryIds = new Set(
    existingScanRows.map((scan) => scan.repositoryId)
  )

  return repositoryRows.filter(
    (repository) => !existingRepositoryIds.has(repository.id)
  )
}

function isOctokitNotFound(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 404
  )
}

async function getGitHubAuthAccessToken(authUserId: string) {
  const db = getAppDb()
  const [account] = await db
    .select({
      accessToken: authAccounts.accessToken,
    })
    .from(authAccounts)
    .where(
      and(
        eq(authAccounts.userId, authUserId),
        eq(authAccounts.providerId, "github")
      )
    )
    .limit(1)

  return account?.accessToken ?? null
}

async function getUserInstallationCandidate(
  username: string,
  appConfig: GitHubAppConfig
) {
  const appOctokit = createAppOctokit({ appConfig })

  try {
    const { data } = await appOctokit.request(
      "GET /users/{username}/installation",
      {
        username,
      }
    )
    return data as GitHubInstallationCandidate
  } catch (error) {
    if (isOctokitNotFound(error)) {
      return null
    }

    throw error
  }
}

async function getOrganizationInstallationCandidates(
  organizationLogins: string[],
  appConfig: GitHubAppConfig
) {
  const appOctokit = createAppOctokit({ appConfig })

  return Promise.all(
    organizationLogins.map(async (org) => {
      try {
        const { data } = await appOctokit.request(
          "GET /orgs/{org}/installation",
          {
            org,
          }
        )
        return data as GitHubInstallationCandidate
      } catch (error) {
        if (isOctokitNotFound(error)) {
          return null
        }

        throw error
      }
    })
  )
}

export async function tryCompleteMissingGitHubInstallation({
  authUserId,
  fallbackEmail,
  fallbackName,
  fallbackAvatarUrl,
}: {
  authUserId: string
  fallbackEmail: string
  fallbackName: string
  fallbackAvatarUrl: string | null | undefined
}): Promise<CompletedInstallation | null> {
  const accessToken = await getGitHubAuthAccessToken(authUserId)

  if (!accessToken) {
    return null
  }

  const appConfig = getGitHubAppConfig()
  const [githubUser, organizationsForUser] = await Promise.all([
    fetchGitHubUserProfile(accessToken),
    fetchGitHubUserOrganizations(accessToken),
  ])
  const [userInstallation, organizationInstallations] = await Promise.all([
    getUserInstallationCandidate(githubUser.login, appConfig),
    getOrganizationInstallationCandidates(
      organizationsForUser.map((organization) => organization.login),
      appConfig
    ),
  ])
  const latestInstallation = [userInstallation, ...organizationInstallations]
    .filter(
      (installation): installation is GitHubInstallationCandidate =>
        installation !== null && installation.suspended_at === null
    )
    .sort(
      (left, right) =>
        new Date(right.updated_at).getTime() -
        new Date(left.updated_at).getTime()
    )[0]

  if (!latestInstallation) {
    return null
  }

  return completeGitHubInstallation({
    authUserId,
    fallbackEmail,
    fallbackName,
    fallbackAvatarUrl,
    githubUser,
    githubInstallationId: latestInstallation.id,
  })
}

export async function completeGitHubInstallationForAuthenticatedUser({
  authUserId,
  fallbackEmail,
  fallbackName,
  fallbackAvatarUrl,
  githubInstallationId,
}: {
  authUserId: string
  fallbackEmail: string
  fallbackName: string
  fallbackAvatarUrl: string | null | undefined
  githubInstallationId: number
}): Promise<CompletedInstallation> {
  const accessToken = await getGitHubAuthAccessToken(authUserId)

  if (!accessToken) {
    throw new Error("GitHub sign-in is required to complete installation")
  }

  const appConfig = getGitHubAppConfig()
  const [githubUser, organizationsForUser] = await Promise.all([
    fetchGitHubUserProfile(accessToken),
    fetchGitHubUserOrganizations(accessToken),
  ])
  const [userInstallation, organizationInstallations] = await Promise.all([
    getUserInstallationCandidate(githubUser.login, appConfig),
    getOrganizationInstallationCandidates(
      organizationsForUser.map((organization) => organization.login),
      appConfig
    ),
  ])
  const isInstallationAccessible = [
    userInstallation,
    ...organizationInstallations,
  ].some(
    (installation) =>
      installation?.id === githubInstallationId &&
      installation.suspended_at === null
  )

  if (!isInstallationAccessible) {
    throw new Error("GitHub installation is not accessible to this user")
  }

  return completeGitHubInstallation({
    authUserId,
    fallbackEmail,
    fallbackName,
    fallbackAvatarUrl,
    githubUser,
    githubInstallationId,
  })
}

export async function setOrganizationAiPrivateRepoOptIn({
  userEmail,
  enabled,
}: {
  userEmail: string
  enabled: boolean
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  await db
    .update(organizations)
    .set({
      aiPrivateRepoOptIn: enabled,
      updatedAt: sql`now()`,
    })
    .where(eq(organizations.id, organization.id))

  return {
    aiPrivateRepoOptIn: enabled,
  }
}

export async function updateOrganizationRulePolicy({
  userEmail,
  ruleKey,
  rulePolicy,
}: {
  userEmail: string
  ruleKey: RuleKey
  rulePolicy: RulePolicy
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const currentPolicy = await getPolicyData(userEmail)
  const supportsAutofix = defaultOrgPolicy.rules[ruleKey].autofixEnabled
  const nextRulePolicy = {
    ...rulePolicy,
    autofixEnabled: supportsAutofix ? rulePolicy.autofixEnabled : false,
  }
  const nextPolicy = orgPolicySchema.parse({
    ...(currentPolicy ?? defaultOrgPolicy),
    rules: {
      ...(currentPolicy ?? defaultOrgPolicy).rules,
      [ruleKey]: nextRulePolicy,
    },
  })
  const db = getAppDb()
  const [existingPolicy] = await db
    .select({ id: orgPolicies.id })
    .from(orgPolicies)
    .where(eq(orgPolicies.organizationId, organization.id))
    .orderBy(desc(orgPolicies.updatedAt))
    .limit(1)

  if (existingPolicy) {
    await db
      .update(orgPolicies)
      .set({
        policyJson: nextPolicy,
        updatedAt: sql`now()`,
      })
      .where(eq(orgPolicies.id, existingPolicy.id))
  } else {
    await db.insert(orgPolicies).values({
      organizationId: organization.id,
      policyJson: nextPolicy,
    })
  }

  await db.insert(activityLogs).values({
    organizationId: organization.id,
    actorType: "user",
    actorId: userEmail,
    eventType: "policy.rule_updated",
    metadataJson: {
      message: `Policy rule ${ruleKey} was updated.`,
      ruleKey,
      severity: nextRulePolicy.severity,
      mode: nextRulePolicy.mode,
      autofixEnabled: nextRulePolicy.autofixEnabled,
      enabled: nextRulePolicy.enabled,
    },
  })

  return nextPolicy
}

export async function buildPolicyRecommendationAiPayload(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [policy, findingRows] = await Promise.all([
    getPolicyData(userEmail),
    db
      .select({
        ruleKey: dbFindings.ruleKey,
        count: sql<number>`cast(count(${dbFindings.id}) as int)`,
      })
      .from(dbFindings)
      .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
      .where(
        and(
          eq(repositories.organizationId, organization.id),
          eq(dbFindings.status, "open")
        )
      )
      .groupBy(dbFindings.ruleKey),
  ])

  if (!policy) {
    return null
  }

  const findingsByRule = mvpRuleKeys.reduce(
    (counts, ruleKey) => ({
      ...counts,
      [ruleKey]: findingRows.find((row) => row.ruleKey === ruleKey)?.count ?? 0,
    }),
    {} as Record<(typeof mvpRuleKeys)[number], number>
  )
  const currentPolicyModes = mvpRuleKeys.reduce(
    (modes, ruleKey) => ({
      ...modes,
      [ruleKey]: policy.rules[ruleKey].mode,
    }),
    {} as Record<(typeof mvpRuleKeys)[number], string>
  )
  const snapshotHash = hashAiInput({ findingsByRule, currentPolicyModes })
  const sourceKey = buildAiSourceKey({
    artifactType: "policy_recommendation",
    organizationId: organization.id,
    snapshotHash,
  })

  return {
    organizationId: organization.id,
    repositoryId: null,
    findingId: null,
    artifactType: "policy_recommendation" as const,
    sourceKey,
    request: {
      artifactType: "policy_recommendation" as const,
      organizationName: organization.displayName,
      findingsByRule,
      currentPolicyModes,
    },
  }
}

export async function getBillingData(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const [repositoryRows, currentSubscription] = await Promise.all([
    getOrganizationRepositories(organization.id),
    getCurrentBillingSubscription(organization.id),
  ])
  const activeRepositoryRows = repositoryRows.filter(
    (repository) => !repository.isArchived && !repository.isDisabled
  )
  const scannedRepositoryRows = activeRepositoryRows.filter(
    (repository) => repository.scanEnabled
  )
  const stripeCustomerId = await getLatestStripeCustomerId(organization.id)
  const paymentHistory = await getBillingPaymentHistory(stripeCustomerId)
  const limits = planLimits[organization.plan]

  return {
    plan: organization.plan,
    billingStatus: organization.billingStatus,
    repositoryCount: repositoryRows.length,
    privateRepoCount: repositoryRows.filter(
      (repository) => repository.isPrivate
    ).length,
    scannedRepositoryCount: scannedRepositoryRows.length,
    scannedPrivateRepoCount: scannedRepositoryRows.filter(
      (repository) => repository.isPrivate
    ).length,
    privateRepoLimit: limits.privateRepoLimit,
    publicRepoLimit: limits.publicRepoLimit,
    privateRepoScanningEnabled: scannedRepositoryRows.some(
      (repository) => repository.isPrivate
    ),
    canManageBilling: Boolean(
      stripeCustomerId &&
      getStripeClient() &&
      isBillingManagerRole(organization.membershipRole)
    ),
    canCancelSubscription: Boolean(
      currentSubscription &&
      !currentSubscription.cancelAtPeriodEnd &&
      getStripeClient() &&
      isBillingManagerRole(organization.membershipRole) &&
      shouldUseBillingPortalForCheckout(currentSubscription.status)
    ),
    currentPeriodEnd: currentSubscription?.currentPeriodEnd ?? null,
    subscriptionCancelAt: currentSubscription?.cancelAt ?? null,
    subscriptionCancelAtPeriodEnd:
      currentSubscription?.cancelAtPeriodEnd ?? false,
    paymentHistoryAvailable: paymentHistory.isAvailable,
    paymentHistory: paymentHistory.payments,
  }
}

export async function reconcileBillingCheckoutSession({
  stripeCheckoutSessionId,
  userEmail,
}: {
  stripeCheckoutSessionId: string
  userEmail: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return
  }

  const stripe = getStripeClient()

  if (!stripe) {
    return
  }

  const session = await stripe.checkout.sessions.retrieve(
    stripeCheckoutSessionId,
    {
      expand: ["subscription"],
    }
  )
  const sessionOrganizationId =
    session.client_reference_id ?? session.metadata?.organizationId ?? null

  if (sessionOrganizationId !== organization.id) {
    console.warn(
      "Skipping Stripe checkout reconciliation for another workspace",
      {
        organizationId: organization.id,
        sessionOrganizationId,
        stripeCheckoutSessionId,
      }
    )
    return
  }

  const subscription =
    typeof session.subscription === "string"
      ? await stripe.subscriptions.retrieve(session.subscription)
      : session.subscription

  if (!subscription) {
    console.warn(
      "Skipping Stripe checkout reconciliation without subscription",
      {
        stripeCheckoutSessionId,
      }
    )
    return
  }

  await syncStripeSubscription({
    db: getAppDb(),
    eventCreatedAt: null,
    subscription,
  })
}

export async function processStripeWebhookEvent(event: Stripe.Event) {
  const stripe = getStripeClient()

  if (!stripe) {
    throw new Error("Stripe is not configured")
  }

  const db = getAppDb()
  const eventCreatedAt = new Date(event.created * 1000)

  return db.transaction(async (tx) => {
    const [processedEvent] = await tx
      .insert(stripeWebhookEvents)
      .values({
        id: event.id,
        eventType: event.type,
        stripeCreatedAt: eventCreatedAt,
      })
      .onConflictDoNothing()
      .returning({ id: stripeWebhookEvents.id })

    if (!processedEvent) {
      return { duplicate: true }
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session
      const subscriptionId = readStripeId(session.subscription)

      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId)

        await syncStripeSubscription({
          db: tx,
          eventCreatedAt,
          subscription,
        })
      }
    }

    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await syncStripeSubscription({
        db: tx,
        eventCreatedAt,
        subscription: event.data.object as Stripe.Subscription,
      })
    }

    return { duplicate: false }
  })
}

async function syncStripeSubscription({
  db,
  eventCreatedAt,
  subscription,
}: {
  db: AppDbExecutor
  eventCreatedAt: Date | null
  subscription: Stripe.Subscription
}) {
  const syncInput = getStripeSubscriptionSyncInput(subscription)

  if (!syncInput) {
    console.warn(
      "Skipping Stripe subscription sync for unrelated subscription",
      {
        stripeSubscriptionId: subscription.id,
      }
    )
    return
  }

  const [existingSubscription] = await db
    .select({
      lastStripeEventCreatedAt: subscriptions.lastStripeEventCreatedAt,
    })
    .from(subscriptions)
    .where(
      eq(subscriptions.stripeSubscriptionId, syncInput.stripeSubscriptionId)
    )
    .limit(1)

  if (
    eventCreatedAt &&
    isStripeEventStale({
      incomingEventCreatedAt: eventCreatedAt,
      lastEventCreatedAt:
        existingSubscription?.lastStripeEventCreatedAt ?? null,
    })
  ) {
    console.warn("Skipping stale Stripe subscription event", {
      incomingEventCreatedAt: eventCreatedAt,
      lastStripeEventCreatedAt: existingSubscription?.lastStripeEventCreatedAt,
      stripeSubscriptionId: syncInput.stripeSubscriptionId,
    })
    return
  }

  await db
    .insert(subscriptions)
    .values({
      organizationId: syncInput.organizationId,
      stripeCustomerId: syncInput.stripeCustomerId,
      stripeSubscriptionId: syncInput.stripeSubscriptionId,
      stripeProductId: syncInput.stripeProductId,
      stripePriceId: syncInput.stripePriceId,
      plan: syncInput.plan,
      status: syncInput.status,
      cancelAt: syncInput.cancelAt,
      cancelAtPeriodEnd: syncInput.cancelAtPeriodEnd,
      currentPeriodEnd: syncInput.currentPeriodEnd,
      lastStripeEventCreatedAt: eventCreatedAt,
    })
    .onConflictDoUpdate({
      target: subscriptions.stripeSubscriptionId,
      set: {
        organizationId: syncInput.organizationId,
        stripeCustomerId: syncInput.stripeCustomerId,
        stripeProductId: syncInput.stripeProductId,
        stripePriceId: syncInput.stripePriceId,
        plan: syncInput.plan,
        status: syncInput.status,
        cancelAt: syncInput.cancelAt,
        cancelAtPeriodEnd: syncInput.cancelAtPeriodEnd,
        currentPeriodEnd: syncInput.currentPeriodEnd,
        lastStripeEventCreatedAt:
          eventCreatedAt ??
          existingSubscription?.lastStripeEventCreatedAt ??
          null,
        updatedAt: sql`now()`,
      },
    })

  const subscriptionRows = await db
    .select({
      createdAt: subscriptions.createdAt,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      lastStripeEventCreatedAt: subscriptions.lastStripeEventCreatedAt,
      plan: subscriptions.plan,
      status: subscriptions.status,
    })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, syncInput.organizationId))

  const canonicalSubscription =
    chooseCanonicalSubscriptionState(subscriptionRows)

  await db
    .update(organizations)
    .set({
      plan: canonicalSubscription.plan,
      billingStatus: canonicalSubscription.billingStatus,
      updatedAt: sql`now()`,
    })
    .where(eq(organizations.id, syncInput.organizationId))

  await updateOrganizationRepositoryEntitlements({
    billingStatus: canonicalSubscription.billingStatus,
    db,
    organizationId: syncInput.organizationId,
    plan: canonicalSubscription.plan,
  })
}

async function updateOrganizationRepositoryEntitlements({
  billingStatus,
  db,
  organizationId,
  plan,
}: {
  billingStatus: BillingStatus
  db: AppDbExecutor
  organizationId: string
  plan: BillingPlan
}) {
  const repositoryRows = await db
    .select({
      id: repositories.id,
      isPrivate: repositories.isPrivate,
    })
    .from(repositories)
    .where(
      and(
        eq(repositories.organizationId, organizationId),
        eq(repositories.isArchived, false),
        eq(repositories.isDisabled, false)
      )
    )
    .orderBy(asc(repositories.fullName))
  const planSelection = selectPlanEligibleRepositories({
    billingStatus,
    plan,
    repositories: repositoryRows,
  })
  const eligibleRepositoryIdSet = new Set(
    planSelection.eligibleRepositories.map((repository) => repository.id)
  )

  await Promise.all(
    repositoryRows.map((repository) =>
      db
        .update(repositories)
        .set({
          scanEnabled: eligibleRepositoryIdSet.has(repository.id),
          updatedAt: sql`now()`,
        })
        .where(eq(repositories.id, repository.id))
    )
  )
}

export async function createBillingPortalUrl(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  if (!isBillingManagerRole(organization.membershipRole)) {
    throw new BillingAuthorizationError()
  }

  const stripe = getStripeClient()
  const stripeCustomerId =
    (await getManageableStripeCustomerId(organization.id)) ??
    (await getLatestStripeCustomerId(organization.id))

  if (!stripe || !stripeCustomerId) {
    return null
  }

  return createBillingPortalSessionUrl(stripe, stripeCustomerId)
}

export async function cancelBillingSubscription(userEmail: string) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  if (!isBillingManagerRole(organization.membershipRole)) {
    throw new BillingAuthorizationError()
  }

  const stripe = getStripeClient()

  if (!stripe) {
    return null
  }

  const subscription = await getCurrentBillingSubscription(organization.id)

  if (
    !subscription ||
    !shouldUseBillingPortalForCheckout(subscription.status)
  ) {
    return null
  }

  if (subscription.cancelAtPeriodEnd) {
    return {
      alreadyScheduled: true,
      currentPeriodEnd: subscription.currentPeriodEnd,
    }
  }

  const updatedSubscription = await stripe.subscriptions.update(
    subscription.stripeSubscriptionId,
    {
      cancel_at_period_end: true,
    }
  )

  await syncStripeSubscription({
    db: getAppDb(),
    eventCreatedAt: null,
    subscription: updatedSubscription,
  })

  const syncInput = getStripeSubscriptionSyncInput(updatedSubscription)

  return {
    alreadyScheduled: false,
    currentPeriodEnd:
      syncInput?.cancelAt ??
      syncInput?.currentPeriodEnd ??
      subscription.currentPeriodEnd,
  }
}

export async function createBillingCheckoutUrl({
  interval,
  planId,
  stripePriceId,
  userEmail,
}: {
  interval: string
  planId: BillingPlan
  stripePriceId: string
  userEmail: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  if (!isBillingManagerRole(organization.membershipRole)) {
    throw new BillingAuthorizationError()
  }

  const stripe = getStripeClient()

  if (!stripe) {
    return null
  }

  const manageableStripeCustomerId = await getManageableStripeCustomerId(
    organization.id
  )

  if (manageableStripeCustomerId) {
    return createBillingPortalSessionUrl(stripe, manageableStripeCustomerId)
  }

  const stripeCustomerId = await getLatestStripeCustomerId(organization.id)
  const metadata = {
    organizationId: organization.id,
    planId,
    interval,
  }
  const session = await stripe.checkout.sessions.create(
    {
      mode: "subscription",
      success_url: `${getAppUrl()}/billing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${getAppUrl()}/pricing?checkout=cancelled`,
      client_reference_id: organization.id,
      customer: stripeCustomerId ?? undefined,
      customer_email: stripeCustomerId ? undefined : userEmail,
      line_items: [
        {
          price: stripePriceId,
          quantity: 1,
        },
      ],
      metadata,
      subscription_data: {
        metadata,
      },
    },
    {
      idempotencyKey: `actionpin-checkout-${organization.id}-${planId}-${interval}`,
    }
  )

  return session.url
}

async function getCurrentBillingSubscription(organizationId: string) {
  const [subscription] = await getAppDb()
    .select({
      cancelAt: subscriptions.cancelAt,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      plan: subscriptions.plan,
      status: subscriptions.status,
      stripeCustomerId: subscriptions.stripeCustomerId,
      stripeSubscriptionId: subscriptions.stripeSubscriptionId,
    })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.organizationId, organizationId),
        inArray(subscriptions.status, ["active", "trialing", "past_due"])
      )
    )
    .orderBy(
      desc(subscriptions.currentPeriodEnd),
      desc(subscriptions.updatedAt)
    )
    .limit(1)

  return subscription ?? null
}

async function createBillingPortalSessionUrl(
  stripe: Stripe,
  stripeCustomerId: string
) {
  const session = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${getAppUrl()}/billing`,
  })

  return session.url
}

async function getLatestStripeCustomerId(organizationId: string) {
  const [subscription] = await getAppDb()
    .select({
      stripeCustomerId: subscriptions.stripeCustomerId,
    })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, organizationId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)

  return subscription?.stripeCustomerId ?? null
}

async function getManageableStripeCustomerId(organizationId: string) {
  const [subscription] = await getAppDb()
    .select({
      status: subscriptions.status,
      stripeCustomerId: subscriptions.stripeCustomerId,
    })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.organizationId, organizationId),
        inArray(subscriptions.status, ["active", "trialing", "past_due"])
      )
    )
    .orderBy(
      desc(subscriptions.currentPeriodEnd),
      desc(subscriptions.updatedAt)
    )
    .limit(1)

  if (
    !subscription ||
    !shouldUseBillingPortalForCheckout(subscription.status)
  ) {
    return null
  }

  return subscription.stripeCustomerId
}

async function getBillingPaymentHistory(
  stripeCustomerId: string | null
): Promise<BillingPaymentHistory> {
  const stripe = getStripeClient()

  if (!stripe || !stripeCustomerId) {
    return {
      isAvailable: true,
      payments: [],
    }
  }

  try {
    const invoices = await stripe.invoices.list({
      customer: stripeCustomerId,
      limit: 12,
    })

    return {
      isAvailable: true,
      payments: invoices.data.map((invoice) => ({
        id: invoice.id,
        date: formatInvoiceDate(invoice.created),
        description: getInvoiceDescription(invoice),
        amount: formatInvoiceAmount(invoice.amount_paid, invoice.currency),
        status: normalizeInvoiceStatus(invoice.status),
        invoiceUrl: invoice.invoice_pdf ?? invoice.hosted_invoice_url ?? null,
      })),
    }
  } catch (error) {
    console.warn("Stripe invoice history could not be loaded", {
      stripeCustomerId,
      error: error instanceof Error ? error.message : "Unknown error",
    })

    return {
      isAvailable: false,
      payments: [],
    }
  }
}

function getInvoiceDescription(invoice: Stripe.Invoice) {
  const lineDescription = invoice.lines.data[0]?.description

  return lineDescription ?? invoice.description ?? "Subscription invoice"
}

function normalizeInvoiceStatus(
  status: Stripe.Invoice.Status | null
): BillingPayment["status"] {
  if (
    status === "paid" ||
    status === "open" ||
    status === "void" ||
    status === "uncollectible" ||
    status === "draft"
  ) {
    return status
  }

  return "failed"
}

function formatInvoiceDate(created: number) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(created * 1000))
}

function formatInvoiceAmount(amount: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100)
}

export async function getRepositoryDetailData(
  userEmail: string,
  repositoryId: string
) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [repository] = await db
    .select({
      id: repositories.id,
      installationId: repositories.installationId,
      fullName: repositories.fullName,
      defaultBranch: repositories.defaultBranch,
      isPrivate: repositories.isPrivate,
      isArchived: repositories.isArchived,
      isDisabled: repositories.isDisabled,
      scanEnabled: repositories.scanEnabled,
    })
    .from(repositories)
    .where(
      and(
        eq(repositories.id, repositoryId),
        eq(repositories.organizationId, organization.id)
      )
    )
    .limit(1)

  if (!repository) {
    return null
  }

  const [summary] = await buildRepositorySummaries([repository])

  if (!summary) {
    return null
  }

  const [findings, scanHistory] = await Promise.all([
    getRepositoryFindings(repository.id),
    getRepositoryScanHistory(repository.id),
  ])

  return {
    repository: summary,
    findings,
    scanHistory,
  }
}

export async function getFindingDetailData(
  userEmail: string,
  findingId: string
) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [finding] = await db
    .select({
      ruleKey: dbFindings.ruleKey,
      id: dbFindings.id,
      repositoryId: dbFindings.repositoryId,
      title: dbFindings.title,
      severity: dbFindings.severity,
      status: dbFindings.status,
      fingerprint: dbFindings.fingerprint,
      summary: dbFindings.summary,
      detailsMarkdown: dbFindings.detailsMarkdown,
      filePath: dbFindings.filePath,
      lineStart: dbFindings.lineStart,
      lineEnd: dbFindings.lineEnd,
      autofixSupported: dbFindings.autofixSupported,
      repositoryIsPrivate: repositories.isPrivate,
      organizationPlan: organizations.plan,
      organizationBillingStatus: organizations.billingStatus,
      organizationAiPrivateRepoOptIn: organizations.aiPrivateRepoOptIn,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(
      and(
        eq(repositories.organizationId, organization.id),
        eq(dbFindings.fingerprint, findingId)
      )
    )
    .limit(1)

  if (!finding) {
    return null
  }

  const workflowFinding = buildFinding(finding)

  if (!workflowFinding) {
    return null
  }

  const availability = evaluateAiAvailability({
    plan: finding.organizationPlan,
    billingStatus: finding.organizationBillingStatus,
    isPrivate: finding.repositoryIsPrivate,
    aiPrivateRepoOptIn: finding.organizationAiPrivateRepoOptIn,
  })
  const [aiExplainer, aiRemediationPlan] = await Promise.all([
    getAiArtifactView({
      artifactType: "finding_explainer",
      sourceKey: `finding:${finding.fingerprint}`,
      availability,
    }),
    finding.autofixSupported
      ? Promise.resolve(null)
      : getAiArtifactView({
          artifactType:
            workflowFinding.fixMode === "assisted"
              ? "assisted_remediation"
              : "remediation_plan",
          sourceKey:
            workflowFinding.fixMode === "assisted"
              ? `assisted:${finding.fingerprint}`
              : `remediation:${finding.fingerprint}`,
          availability,
        }),
  ])

  return {
    ...workflowFinding,
    id: finding.id,
    repositoryId: finding.repositoryId,
    aiExplainer,
    aiRemediationPlan,
    aiAvailability: availability,
  }
}

export async function queueManualRepositoryScan({
  userEmail,
  repositoryId,
}: {
  userEmail: string
  repositoryId: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [repository] = await db
    .select({
      id: repositories.id,
      installationId: repositories.installationId,
      isPrivate: repositories.isPrivate,
    })
    .from(repositories)
    .where(
      and(
        eq(repositories.id, repositoryId),
        eq(repositories.organizationId, organization.id)
      )
    )
    .limit(1)

  if (!repository) {
    return null
  }

  const eligibleRepositoryIds = new Set(
    selectPlanEligibleRepositories({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      repositories: await getActiveOrganizationRepositories(organization.id),
    }).eligibleRepositories.map((eligibleRepository) => eligibleRepository.id)
  )

  if (!eligibleRepositoryIds.has(repository.id)) {
    return {
      queued: false as const,
      reason: "plan_limit" as const,
    }
  }

  const [scan] = await db
    .insert(scans)
    .values({
      repositoryId: repository.id,
      triggerType: "manual",
      status: "queued",
    })
    .returning({ id: scans.id })

  if (!scan) {
    throw new Error("Could not create repository scan")
  }

  await enqueueRepositoryScans([
    {
      repositoryId: repository.id,
      scanId: scan.id,
      installationId: repository.installationId,
      triggerType: "manual",
    },
  ])

  return {
    queued: true as const,
    scanId: scan.id,
  }
}

export async function queueManualOrganizationScan({
  userEmail,
}: {
  userEmail: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const repositoryRows = await getActiveOrganizationRepositories(
    organization.id
  )
  const eligibleRepositoryRows = selectPlanEligibleRepositories({
    plan: organization.plan,
    billingStatus: organization.billingStatus,
    repositories: repositoryRows,
  }).eligibleRepositories

  if (eligibleRepositoryRows.length === 0) {
    return { scanCount: 0 }
  }

  const db = getAppDb()
  const scanRows = await db
    .insert(scans)
    .values(
      eligibleRepositoryRows.map((repository) => ({
        repositoryId: repository.id,
        triggerType: "manual" as const,
        status: "queued" as const,
      }))
    )
    .returning({
      id: scans.id,
      repositoryId: scans.repositoryId,
    })
  const repositoryById = new Map(
    eligibleRepositoryRows.map((repository) => [repository.id, repository])
  )

  await enqueueRepositoryScans(
    scanRows.map((scan) => ({
      repositoryId: scan.repositoryId,
      scanId: scan.id,
      installationId:
        repositoryById.get(scan.repositoryId)?.installationId ?? "",
      triggerType: "manual" as const,
    }))
  )

  return { scanCount: scanRows.length }
}

export async function queueFindingFixPullRequest({
  userEmail,
  findingFingerprint,
}: {
  userEmail: string
  findingFingerprint: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  const db = getAppDb()
  const [[domainUser], [finding]] = await Promise.all([
    db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, userEmail))
      .limit(1),
    db
      .select({
        id: dbFindings.id,
        repositoryId: dbFindings.repositoryId,
        installationId: repositories.installationId,
        isPrivate: repositories.isPrivate,
      })
      .from(dbFindings)
      .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
      .where(
        and(
          eq(repositories.organizationId, organization.id),
          eq(dbFindings.fingerprint, findingFingerprint),
          eq(dbFindings.status, "open"),
          eq(dbFindings.autofixSupported, true)
        )
      )
      .limit(1),
  ])

  if (!domainUser || !finding) {
    return null
  }

  const eligibleRepositoryIds = new Set(
    selectPlanEligibleRepositories({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      repositories: await getActiveOrganizationRepositories(organization.id),
    }).eligibleRepositories.map((repository) => repository.id)
  )

  if (
    !eligibleRepositoryIds.has(finding.repositoryId) ||
    !isFeatureEnabledForPlan({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      feature: "fixPrEnabled",
    })
  ) {
    return {
      queued: false as const,
      reason: "plan_limit" as const,
    }
  }

  await enqueueFixPullRequest({
    repositoryId: finding.repositoryId,
    installationId: finding.installationId,
    findingIds: [finding.id],
    requestedByUserId: domainUser.id,
  })

  return {
    queued: true as const,
  }
}

export async function queueRepositorySafeHardening({
  userEmail,
  repositoryId,
}: {
  userEmail: string
  repositoryId: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  if (
    !isFeatureEnabledForPlan({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      feature: "fixPrEnabled",
    })
  ) {
    return {
      queued: false as const,
      reason: "plan_limit" as const,
    }
  }

  const db = getAppDb()
  const [[domainUser], [repository]] = await Promise.all([
    db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, userEmail))
      .limit(1),
    db
      .select({ id: repositories.id })
      .from(repositories)
      .where(
        and(
          eq(repositories.id, repositoryId),
          eq(repositories.organizationId, organization.id),
          eq(repositories.scanEnabled, true)
        )
      )
      .limit(1),
  ])

  if (!domainUser || !repository) {
    return null
  }

  const activeRun = await findActiveRemediationRun({
    organizationId: organization.id,
    repositoryId,
  })

  if (activeRun) {
    return {
      queued: false as const,
      reason: "already_running" as const,
      remediationRunId: activeRun.id,
    }
  }

  const [run] = await db
    .insert(remediationRuns)
    .values({
      organizationId: organization.id,
      repositoryId,
      requestedByUserId: domainUser.id,
      scope: "repository",
      status: "queued",
      summaryJson: {},
    })
    .returning({ id: remediationRuns.id })

  if (!run) {
    return null
  }

  await enqueueRemediationRun({
    remediationRunId: run.id,
    organizationId: organization.id,
    repositoryId,
    scope: "repository",
    requestedByUserId: domainUser.id,
  })

  return {
    queued: true as const,
    remediationRunId: run.id,
  }
}

export async function queueOrganizationSafeHardening({
  userEmail,
}: {
  userEmail: string
}) {
  const organization = await getCurrentOrganization(userEmail)

  if (!organization) {
    return null
  }

  if (
    !isFeatureEnabledForPlan({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      feature: "fixPrEnabled",
    })
  ) {
    return {
      queued: false as const,
      reason: "plan_limit" as const,
    }
  }

  const db = getAppDb()
  const [domainUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, userEmail))
    .limit(1)

  if (!domainUser) {
    return null
  }

  const activeRun = await findActiveRemediationRun({
    organizationId: organization.id,
    repositoryId: null,
  })

  if (activeRun) {
    return {
      queued: false as const,
      reason: "already_running" as const,
      remediationRunId: activeRun.id,
    }
  }

  const [run] = await db
    .insert(remediationRuns)
    .values({
      organizationId: organization.id,
      requestedByUserId: domainUser.id,
      scope: "organization",
      status: "queued",
      summaryJson: {},
    })
    .returning({ id: remediationRuns.id })

  if (!run) {
    return null
  }

  await enqueueRemediationRun({
    remediationRunId: run.id,
    organizationId: organization.id,
    scope: "organization",
    requestedByUserId: domainUser.id,
  })

  return {
    queued: true as const,
    remediationRunId: run.id,
  }
}

async function getCurrentOrganization(
  userEmail: string
): Promise<CurrentOrganization | null> {
  const db = getAppDb()
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, userEmail))
    .limit(1)

  if (!user) {
    return null
  }

  const [membership] = await db
    .select({
      id: organizations.id,
      githubLogin: organizations.githubLogin,
      displayName: organizations.displayName,
      membershipRole: organizationMemberships.role,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
      aiPrivateRepoOptIn: organizations.aiPrivateRepoOptIn,
    })
    .from(organizationMemberships)
    .innerJoin(
      organizations,
      eq(organizationMemberships.organizationId, organizations.id)
    )
    .where(eq(organizationMemberships.userId, user.id))
    .orderBy(asc(organizations.displayName))
    .limit(1)

  return membership ?? null
}

async function getOrganizationRepositories(organizationId: string) {
  const db = getAppDb()

  return db
    .select({
      id: repositories.id,
      installationId: repositories.installationId,
      fullName: repositories.fullName,
      defaultBranch: repositories.defaultBranch,
      isPrivate: repositories.isPrivate,
      isArchived: repositories.isArchived,
      isDisabled: repositories.isDisabled,
      scanEnabled: repositories.scanEnabled,
    })
    .from(repositories)
    .where(eq(repositories.organizationId, organizationId))
    .orderBy(asc(repositories.fullName))
}

async function getActiveOrganizationRepositories(organizationId: string) {
  const repositoryRows = await getOrganizationRepositories(organizationId)

  return repositoryRows.filter(
    (repository) =>
      !repository.isArchived && !repository.isDisabled && repository.scanEnabled
  )
}

async function getRepositorySummaries(organizationId: string) {
  const repositoryRows = await getOrganizationRepositories(organizationId)
  return buildRepositorySummaries(repositoryRows)
}

async function buildRepositorySummaries(
  repositoryRows: Awaited<ReturnType<typeof getOrganizationRepositories>>
) {
  if (repositoryRows.length === 0) {
    return []
  }

  const db = getAppDb()
  const repositoryIds = repositoryRows.map((repository) => repository.id)
  const [workflowCountRows, findingSeverityRows, latestScanRows] =
    await Promise.all([
      db
        .select({
          repositoryId: workflows.repositoryId,
          count: sql<number>`cast(count(${workflows.id}) as int)`,
        })
        .from(workflows)
        .where(inArray(workflows.repositoryId, repositoryIds))
        .groupBy(workflows.repositoryId),
      db
        .select({
          repositoryId: dbFindings.repositoryId,
          severity: dbFindings.severity,
          count: sql<number>`cast(count(${dbFindings.id}) as int)`,
        })
        .from(dbFindings)
        .where(
          and(
            inArray(dbFindings.repositoryId, repositoryIds),
            eq(dbFindings.status, "open")
          )
        )
        .groupBy(dbFindings.repositoryId, dbFindings.severity),
      db
        .select({
          repositoryId: scans.repositoryId,
          status: scans.status,
          completedAt: scans.completedAt,
          startedAt: scans.startedAt,
          createdAt: scans.createdAt,
        })
        .from(scans)
        .where(inArray(scans.repositoryId, repositoryIds))
        .orderBy(desc(scans.createdAt)),
    ])

  const workflowCounts = new Map(
    workflowCountRows.map((row) => [row.repositoryId, row.count])
  )
  const latestScans = new Map<string, (typeof latestScanRows)[number]>()

  for (const scan of latestScanRows) {
    if (!latestScans.has(scan.repositoryId)) {
      latestScans.set(scan.repositoryId, scan)
    }
  }

  return repositoryRows.map((repository) => {
    const findingsBySeverity = severityCountsForRepository(
      findingSeverityRows,
      repository.id
    )
    const openFindings = Object.values(findingsBySeverity).reduce(
      (total, count) => total + count,
      0
    )

    return buildRepositorySummary({
      repository,
      workflowCount: workflowCounts.get(repository.id) ?? 0,
      openFindings,
      findingsBySeverity,
      latestScan: latestScans.get(repository.id) ?? null,
    })
  })
}

async function getOrganizationFindingSeverityCounts(organizationId: string) {
  const db = getAppDb()
  const rows = await db
    .select({
      severity: dbFindings.severity,
      count: sql<number>`cast(count(${dbFindings.id}) as int)`,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .where(
      and(
        eq(repositories.organizationId, organizationId),
        eq(dbFindings.status, "open")
      )
    )
    .groupBy(dbFindings.severity)

  return rows.reduce((counts, row) => {
    counts[row.severity] = row.count
    return counts
  }, emptySeverityCounts())
}

async function getNewFindingsThisWeekCount(organizationId: string) {
  const db = getAppDb()
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const [row] = await db
    .select({
      count: sql<number>`cast(count(${dbFindings.id}) as int)`,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .where(
      and(
        eq(repositories.organizationId, organizationId),
        eq(dbFindings.status, "open"),
        sql`${dbFindings.firstSeenAt} >= ${oneWeekAgo}`
      )
    )

  return row?.count ?? 0
}

async function getOpenFixPrCount(organizationId: string) {
  const db = getAppDb()
  const [row] = await db
    .select({
      count: sql<number>`cast(count(${fixPullRequests.id}) as int)`,
    })
    .from(fixPullRequests)
    .innerJoin(repositories, eq(fixPullRequests.repositoryId, repositories.id))
    .where(
      and(
        eq(repositories.organizationId, organizationId),
        eq(fixPullRequests.status, "open")
      )
    )

  return row?.count ?? 0
}

async function getOrganizationFindings(organizationId: string, limit?: number) {
  const db = getAppDb()
  const query = db
    .select({
      ruleKey: dbFindings.ruleKey,
      title: dbFindings.title,
      severity: dbFindings.severity,
      status: dbFindings.status,
      fingerprint: dbFindings.fingerprint,
      summary: dbFindings.summary,
      detailsMarkdown: dbFindings.detailsMarkdown,
      filePath: dbFindings.filePath,
      lineStart: dbFindings.lineStart,
      lineEnd: dbFindings.lineEnd,
      autofixSupported: dbFindings.autofixSupported,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .where(
      and(
        eq(repositories.organizationId, organizationId),
        eq(dbFindings.status, "open")
      )
    )
    .orderBy(desc(dbFindings.lastSeenAt))

  const rows = limit ? await query.limit(limit) : await query
  return rows.map(buildFinding).filter((finding) => finding !== null)
}

async function getRepositoryFindings(repositoryId: string) {
  const db = getAppDb()
  const rows = await db
    .select({
      ruleKey: dbFindings.ruleKey,
      title: dbFindings.title,
      severity: dbFindings.severity,
      status: dbFindings.status,
      fingerprint: dbFindings.fingerprint,
      summary: dbFindings.summary,
      detailsMarkdown: dbFindings.detailsMarkdown,
      filePath: dbFindings.filePath,
      lineStart: dbFindings.lineStart,
      lineEnd: dbFindings.lineEnd,
      autofixSupported: dbFindings.autofixSupported,
    })
    .from(dbFindings)
    .where(
      and(
        eq(dbFindings.repositoryId, repositoryId),
        eq(dbFindings.status, "open")
      )
    )
    .orderBy(desc(dbFindings.lastSeenAt))

  return rows.map(buildFinding).filter((finding) => finding !== null)
}

async function getRepositoryScanHistory(repositoryId: string) {
  const db = getAppDb()

  return db
    .select({
      id: scans.id,
      status: scans.status,
      triggerType: scans.triggerType,
      startedAt: scans.startedAt,
      completedAt: scans.completedAt,
      errorMessage: scans.errorMessage,
      createdAt: scans.createdAt,
    })
    .from(scans)
    .where(eq(scans.repositoryId, repositoryId))
    .orderBy(desc(scans.createdAt))
    .limit(8)
}

async function getOrganizationActivity(organizationId: string, limit: number) {
  const db = getAppDb()
  const rows = await db
    .select({
      activity: {
        id: activityLogs.id,
        eventType: activityLogs.eventType,
        actorType: activityLogs.actorType,
        metadataJson: activityLogs.metadataJson,
        createdAt: activityLogs.createdAt,
      },
      repositoryName: repositories.fullName,
    })
    .from(activityLogs)
    .leftJoin(repositories, eq(activityLogs.repositoryId, repositories.id))
    .where(eq(activityLogs.organizationId, organizationId))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit)

  return rows.map((row) =>
    buildActivityLogEntry({
      activity: row.activity,
      repositoryName: row.repositoryName,
    })
  )
}

function severityCountsForRepository(
  rows: Array<{ repositoryId: string; severity: Severity; count: number }>,
  repositoryId: string
) {
  return rows.reduce((counts, row) => {
    if (row.repositoryId === repositoryId) {
      counts[row.severity] = row.count
    }

    return counts
  }, emptySeverityCounts())
}

function buildFinding(finding: {
  ruleKey: string
  title: string
  severity: Severity
  status: "open" | "fixed" | "muted" | "obsolete"
  fingerprint: string
  summary: string
  detailsMarkdown: string
  filePath: string
  lineStart: number | null
  lineEnd: number | null
  autofixSupported: boolean
}) {
  const ruleKey = ruleKeySchema.safeParse(finding.ruleKey)

  if (!ruleKey.success) {
    return null
  }

  return buildWorkflowFinding({
    ...finding,
    ruleKey: ruleKey.data,
  })
}

function evaluateOrganizationAiAvailability(
  organization: CurrentOrganization
): AiAvailability {
  return evaluateAiAvailability({
    plan: organization.plan,
    billingStatus: organization.billingStatus,
    isPrivate: false,
    aiPrivateRepoOptIn: organization.aiPrivateRepoOptIn,
  })
}

async function getAiArtifactView({
  artifactType,
  sourceKey,
  availability,
}: {
  artifactType: AiArtifactType
  sourceKey: string
  availability: AiAvailability
}): Promise<AiArtifactView> {
  if (!availability.enabled) {
    return {
      status: "unavailable",
      summary: null,
      contentMarkdown: null,
      availabilityReason: availability.reason,
      generatedAt: null,
    }
  }

  const db = getAppDb()
  const [artifact] = await db
    .select({
      status: aiArtifacts.status,
      summary: aiArtifacts.summary,
      contentMarkdown: aiArtifacts.contentMarkdown,
      generatedAt: aiArtifacts.generatedAt,
    })
    .from(aiArtifacts)
    .where(
      and(
        eq(aiArtifacts.artifactType, artifactType),
        eq(aiArtifacts.sourceKey, sourceKey)
      )
    )
    .limit(1)

  if (!artifact) {
    return {
      status: "pending",
      summary: null,
      contentMarkdown: null,
      availabilityReason: "available",
      generatedAt: null,
    }
  }

  return {
    status: artifact.status,
    summary: artifact.summary,
    contentMarkdown: artifact.contentMarkdown,
    availabilityReason: "available",
    generatedAt: artifact.generatedAt?.toISOString() ?? null,
  }
}

async function getLatestAiArtifactView({
  organizationId,
  artifactType,
  availability,
}: {
  organizationId: string
  artifactType: AiArtifactType
  availability: AiAvailability
}): Promise<AiArtifactView> {
  if (!availability.enabled) {
    return {
      status: "unavailable",
      summary: null,
      contentMarkdown: null,
      availabilityReason: availability.reason,
      generatedAt: null,
    }
  }

  const db = getAppDb()
  const [artifact] = await db
    .select({
      status: aiArtifacts.status,
      summary: aiArtifacts.summary,
      contentMarkdown: aiArtifacts.contentMarkdown,
      generatedAt: aiArtifacts.generatedAt,
    })
    .from(aiArtifacts)
    .where(
      and(
        eq(aiArtifacts.organizationId, organizationId),
        eq(aiArtifacts.artifactType, artifactType)
      )
    )
    .orderBy(desc(aiArtifacts.updatedAt))
    .limit(1)

  if (!artifact) {
    return {
      status: "pending",
      summary: null,
      contentMarkdown: null,
      availabilityReason: "available",
      generatedAt: null,
    }
  }

  return {
    status: artifact.status,
    summary: artifact.summary,
    contentMarkdown: artifact.contentMarkdown,
    availabilityReason: "available",
    generatedAt: artifact.generatedAt?.toISOString() ?? null,
  }
}
