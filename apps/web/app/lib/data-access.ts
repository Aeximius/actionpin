import {
  aiArtifacts,
  activityLogs,
  and,
  asc,
  createDb,
  desc,
  eq,
  findings as dbFindings,
  fixPullRequests,
  inArray,
  organizationMemberships,
  organizations,
  orgPolicies,
  repositories,
  scans,
  sql,
  users,
  workflows,
} from "@workspace/db"
import {
  buildAiSourceKey,
  evaluateAiAvailability,
  hashAiInput,
} from "@workspace/ai"
import {
  type AiArtifactView,
  type AiAvailability,
  type AiArtifactType,
  defaultOrgPolicy,
  mvpRuleKeys,
  orgPolicySchema,
  ruleKeySchema,
} from "@workspace/types"

import {
  buildActivityLogEntry,
  buildDashboardOrgSummary,
  buildRepositorySummary,
  buildWorkflowFinding,
  emptySeverityCounts,
} from "./data-mappers"

type AppDbGlobal = typeof globalThis & {
  actionPinAppDb?: ReturnType<typeof createDb>
}

type CurrentOrganization = {
  id: string
  githubLogin: string
  displayName: string
  plan: "free" | "starter" | "team"
  billingStatus:
    | "none"
    | "trialing"
    | "active"
    | "past_due"
    | "canceled"
    | "inactive"
  aiPrivateRepoOptIn: boolean
}

type Severity = "low" | "medium" | "high" | "critical"

function getRequiredEnv(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

function getAppDb() {
  const globalForDb = globalThis as AppDbGlobal

  globalForDb.actionPinAppDb ??= createDb(getRequiredEnv("DATABASE_URL"))
  return globalForDb.actionPinAppDb.db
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
      [ruleKey]:
        findingRows.find((row) => row.ruleKey === ruleKey)?.count ?? 0,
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

  const repositoryRows = await getOrganizationRepositories(organization.id)

  return {
    plan: organization.plan,
    billingStatus: organization.billingStatus,
    privateRepoCount: repositoryRows.filter(
      (repository) => repository.isPrivate
    ).length,
    privateRepoScanningEnabled: organization.billingStatus === "active",
  }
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
      fullName: repositories.fullName,
      defaultBranch: repositories.defaultBranch,
      isPrivate: repositories.isPrivate,
      isArchived: repositories.isArchived,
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

  const findings = await getRepositoryFindings(repository.id)

  return {
    repository: summary,
    findings,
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
          artifactType: "remediation_plan",
          sourceKey: `remediation:${finding.fingerprint}`,
          availability,
        }),
  ])

  return {
    ...workflowFinding,
    aiExplainer,
    aiRemediationPlan,
    aiAvailability: availability,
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
      fullName: repositories.fullName,
      defaultBranch: repositories.defaultBranch,
      isPrivate: repositories.isPrivate,
      isArchived: repositories.isArchived,
    })
    .from(repositories)
    .where(eq(repositories.organizationId, organizationId))
    .orderBy(asc(repositories.fullName))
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
