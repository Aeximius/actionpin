import {
  type DigestWeeklyPayload,
  type AiGeneratePayload,
  type FixPrCreatePayload,
  type InstallationSyncPayload,
  type PrScanPayload,
  type RepoScanPayload,
} from "@workspace/queue"
import {
  buildAiSourceKey,
  evaluateAiAvailability,
  generateAiArtifact,
  hashAiInput,
  type AiGenerationConfig,
  type FindingSummaryInput,
  type GenerateAiArtifactInput,
} from "@workspace/ai"
import {
  aiArtifacts,
  and,
  createDb,
  eq,
  findings as dbFindings,
  organizations,
  repositories,
  sql,
} from "@workspace/db"
import {
  createCheckRunConclusion,
  isWorkflowPath,
} from "@workspace/github"
import {
  applySupportedFixes,
  createFixPullRequestBody,
  scanWorkflow,
} from "@workspace/rules-engine"
import type { WorkflowFinding } from "@workspace/types"

type AppDb = ReturnType<typeof createDb>["db"]

interface ProcessorDependencies {
  db?: AppDb
  aiConfig?: AiGenerationConfig
}

export async function processInstallationSync(payload: InstallationSyncPayload) {
  return {
    synced: true,
    organizationId: payload.organizationId,
    nextJobs: ["repo.scan"],
  }
}

export async function processRepoScan(
  payload: RepoScanPayload,
  dependencies: ProcessorDependencies = {}
) {
  const findings = scanWorkflow({
    repositoryId: payload.repositoryId,
    path: ".github/workflows/ci.yml",
    content: "name: CI\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm test\n",
  })

  const aiJobs = await buildAiJobsForFindings({
    db: dependencies.db,
    repositoryId: payload.repositoryId,
    findings,
  })

  return {
    scanId: payload.scanId,
    status: "succeeded",
    findingCount: findings.length,
    findings,
    aiJobs,
  }
}

export async function processPrScan(
  payload: PrScanPayload,
  dependencies: ProcessorDependencies = {}
) {
  const changedWorkflowPaths = payload.changedWorkflowPaths.filter(isWorkflowPath)
  const blockingFindingCount = 0
  const conclusion = createCheckRunConclusion(blockingFindingCount)
  const repositoryContext = await loadRepositoryContext(
    dependencies.db,
    payload.repositoryId
  )
  const aiReview =
    repositoryContext && isAiAllowed(repositoryContext)
      ? await generateAndPersistArtifact({
          db: dependencies.db,
          organizationId: repositoryContext.organizationId,
          repositoryId: repositoryContext.repositoryId,
          findingId: null,
          sourceKey: buildAiSourceKey({
            artifactType: "pr_review_summary",
            repositoryId: repositoryContext.repositoryId,
            pullRequestNumber: payload.pullRequestNumber,
            headSha: payload.headSha,
          }),
          request: {
            artifactType: "pr_review_summary",
            repositoryFullName: repositoryContext.repositoryFullName,
            pullRequestNumber: payload.pullRequestNumber,
            changedWorkflowPaths,
            findingSummaries: [],
            conclusion,
          },
          aiConfig: dependencies.aiConfig,
        })
      : null

  return {
    pullRequestNumber: payload.pullRequestNumber,
    changedWorkflowPaths,
    conclusion,
    aiReviewMarkdown: aiReview?.contentMarkdown ?? null,
  }
}

export async function processFixPrCreate(payload: FixPrCreatePayload) {
  const workflowContent = "name: CI\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm test\n"
  const findings = scanWorkflow({
    repositoryId: payload.repositoryId,
    path: ".github/workflows/ci.yml",
    content: workflowContent,
  })
  const patch = applySupportedFixes({
    content: workflowContent,
    findings,
    resolvedActionShas: {},
  })
  const body = createFixPullRequestBody({
    findings: findings.filter((finding) =>
      patch.appliedFindingFingerprints.includes(finding.fingerprint)
    ),
    filesChanged: [".github/workflows/ci.yml"],
    assumptions: [],
  })

  return {
    branchName: `actionpin/fix/${payload.repositoryId}/${Date.now().toString(36)}`,
    changed: patch.changed,
    body,
  }
}

export async function processDigestWeekly(
  payload: DigestWeeklyPayload,
  dependencies: ProcessorDependencies = {}
) {
  const organizationContext = await loadOrganizationDigestContext(
    dependencies.db,
    payload.organizationId
  )
  const isoWeek = getIsoWeek(new Date())
  const aiDigest =
    organizationContext && organizationContext.availability.enabled
      ? await generateAndPersistArtifact({
          db: dependencies.db,
          organizationId: organizationContext.organizationId,
          repositoryId: null,
          findingId: null,
          sourceKey: buildAiSourceKey({
            artifactType: "weekly_digest_summary",
            organizationId: organizationContext.organizationId,
            isoWeek,
          }),
          request: {
            artifactType: "weekly_digest_summary",
            organizationName: organizationContext.organizationName,
            newFindingsCount: organizationContext.topFindings.length,
            resolvedFindingsCount: 0,
            openFixPrCount: 0,
            topFindings: organizationContext.topFindings,
          },
          aiConfig: dependencies.aiConfig,
        })
      : null

  return {
    organizationId: payload.organizationId,
    sent: true,
    sections: ["posture changes", "new findings", "resolved findings", "fix opportunities"],
    aiDigestMarkdown: aiDigest?.contentMarkdown ?? null,
  }
}

export async function processAiGenerate(
  payload: AiGeneratePayload,
  dependencies: ProcessorDependencies = {}
) {
  return generateAndPersistArtifact({
    db: dependencies.db,
    organizationId: payload.organizationId,
    repositoryId: payload.repositoryId,
    findingId: payload.findingId,
    sourceKey: payload.sourceKey,
    request: payload.request,
    aiConfig: dependencies.aiConfig,
  })
}

async function buildAiJobsForFindings({
  db,
  repositoryId,
  findings,
}: {
  db?: AppDb
  repositoryId: string
  findings: WorkflowFinding[]
}): Promise<AiGeneratePayload[]> {
  const repositoryContext = await loadRepositoryContext(db, repositoryId)

  if (!repositoryContext || !isAiAllowed(repositoryContext)) {
    return []
  }

  return findings.flatMap((finding) => {
    const findingId = finding.fingerprint
    const explainerJob = buildFindingAiPayload({
      repositoryContext,
      finding,
      findingId,
      artifactType: "finding_explainer",
    })

    if (finding.autofixSupported) {
      return [explainerJob]
    }

    return [
      explainerJob,
      buildFindingAiPayload({
        repositoryContext,
        finding,
        findingId,
        artifactType: "remediation_plan",
      }),
    ]
  })
}

function buildFindingAiPayload({
  repositoryContext,
  finding,
  findingId,
  artifactType,
}: {
  repositoryContext: RepositoryContext
  finding: WorkflowFinding
  findingId: string
  artifactType: "finding_explainer" | "remediation_plan"
}): AiGeneratePayload {
  return {
    organizationId: repositoryContext.organizationId,
    repositoryId: repositoryContext.repositoryId,
    findingId: null,
    artifactType,
    sourceKey: buildAiSourceKey({
      artifactType,
      findingId,
    }),
    request: {
      artifactType,
      finding,
      repositoryFullName: repositoryContext.repositoryFullName,
      workflowSnippet: finding.offendingSnippet,
    },
  }
}

async function generateAndPersistArtifact({
  db,
  organizationId,
  repositoryId,
  findingId,
  sourceKey,
  request,
  aiConfig,
}: {
  db?: AppDb
  organizationId: string
  repositoryId: string | null
  findingId: string | null
  sourceKey: string
  request: GenerateAiArtifactInput
  aiConfig?: AiGenerationConfig
}) {
  const pendingHash = hashAiInput(request)

  if (db) {
    await db
      .insert(aiArtifacts)
      .values({
        organizationId,
        repositoryId,
        findingId,
        artifactType: request.artifactType,
        sourceKey,
        inputHash: pendingHash,
        status: "pending",
        structuredJson: {},
      })
      .onConflictDoUpdate({
        target: [aiArtifacts.artifactType, aiArtifacts.sourceKey],
        set: {
          inputHash: pendingHash,
          status: "pending",
          updatedAt: sql`now()`,
        },
      })
  }

  const artifact = await generateAiArtifact(request, aiConfig)

  if (db) {
    await db
      .insert(aiArtifacts)
      .values({
        organizationId,
        repositoryId,
        findingId,
        artifactType: artifact.artifactType,
        sourceKey,
        inputHash: artifact.inputHash,
        status: "ready",
        title: artifact.title,
        summary: artifact.summary,
        contentMarkdown: artifact.contentMarkdown,
        structuredJson: artifact.structuredJson,
        model: artifact.model,
        generatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [aiArtifacts.artifactType, aiArtifacts.sourceKey],
        set: {
          inputHash: artifact.inputHash,
          status: "ready",
          title: artifact.title,
          summary: artifact.summary,
          contentMarkdown: artifact.contentMarkdown,
          structuredJson: artifact.structuredJson,
          model: artifact.model,
          lastError: null,
          generatedAt: new Date(),
          updatedAt: sql`now()`,
        },
      })
  }

  return artifact
}

interface RepositoryContext {
  organizationId: string
  organizationName: string
  repositoryId: string
  repositoryFullName: string
  isPrivate: boolean
  aiPrivateRepoOptIn: boolean
  plan: "free" | "starter" | "team"
  billingStatus:
    | "none"
    | "trialing"
    | "active"
    | "past_due"
    | "canceled"
    | "inactive"
}

async function loadRepositoryContext(
  db: AppDb | undefined,
  repositoryId: string
): Promise<RepositoryContext | null> {
  if (!db) {
    return null
  }

  const [row] = await db
    .select({
      organizationId: organizations.id,
      organizationName: organizations.displayName,
      repositoryId: repositories.id,
      repositoryFullName: repositories.fullName,
      isPrivate: repositories.isPrivate,
      aiPrivateRepoOptIn: organizations.aiPrivateRepoOptIn,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(repositories)
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(eq(repositories.id, repositoryId))
    .limit(1)

  return row ?? null
}

function isAiAllowed(context: RepositoryContext) {
  return evaluateAiAvailability({
    plan: context.plan,
    billingStatus: context.billingStatus,
    isPrivate: context.isPrivate,
    aiPrivateRepoOptIn: context.aiPrivateRepoOptIn,
  }).enabled
}

async function loadOrganizationDigestContext(
  db: AppDb | undefined,
  organizationId: string
) {
  if (!db) {
    return null
  }

  const [organization] = await db
    .select({
      organizationId: organizations.id,
      organizationName: organizations.displayName,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)

  if (!organization) {
    return null
  }

  const rows = await db
    .select({
      title: dbFindings.title,
      ruleKey: dbFindings.ruleKey,
      severity: dbFindings.severity,
      repository: repositories.fullName,
      filePath: dbFindings.filePath,
      summary: dbFindings.summary,
      autofixSupported: dbFindings.autofixSupported,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .where(
      and(
        eq(repositories.organizationId, organization.organizationId),
        eq(dbFindings.status, "open")
      )
    )
    .limit(8)

  const topFindings: FindingSummaryInput[] = rows.map((row) => ({
    title: row.title,
    ruleKey: row.ruleKey as FindingSummaryInput["ruleKey"],
    severity: row.severity,
    repository: row.repository,
    filePath: row.filePath,
    summary: row.summary,
    autofixSupported: row.autofixSupported,
  }))

  return {
    ...organization,
    topFindings,
    availability: evaluateAiAvailability({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      isPrivate: false,
      aiPrivateRepoOptIn: true,
    }),
  }
}

function getIsoWeek(date: Date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNumber = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const weekNumber = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)

  return `${target.getUTCFullYear()}-W${String(weekNumber).padStart(2, "0")}`
}
