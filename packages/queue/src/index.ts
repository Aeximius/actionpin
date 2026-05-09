import { Queue, type QueueOptions } from "bullmq"
import { Redis } from "ioredis"
import { z } from "zod"

import {
  aiArtifactTypeSchema,
  fixModeSchema,
  ruleKeySchema,
  severitySchema,
} from "@workspace/types"

export const queueNames = {
  installationSync: "installation.sync",
  repoScan: "repo.scan",
  prScan: "pr.scan",
  fixPrCreate: "fix-pr.create",
  remediationRun: "remediation.run",
  digestWeekly: "digest.weekly",
  repoRescanScheduled: "repo.rescan.scheduled",
  aiGenerate: "ai.generate",
} as const

export const triggerTypeSchema = z.enum([
  "installation",
  "manual",
  "push",
  "pull_request",
  "scheduled",
])

export const installationSyncPayloadSchema = z.object({
  installationId: z.string().min(1),
  githubInstallationId: z.number().int().positive(),
  organizationId: z.string().min(1),
  trigger: z.enum(["created", "repositories_added", "manual", "scheduled"]),
})

export const repoScanPayloadSchema = z.object({
  repositoryId: z.string().min(1),
  scanId: z.string().min(1),
  installationId: z.string().min(1),
  headSha: z.string().optional(),
  triggerType: triggerTypeSchema,
})

export const prScanPayloadSchema = z.object({
  repositoryId: z.string().min(1),
  scanId: z.string().min(1).optional(),
  pullRequestNumber: z.number().int().positive(),
  headSha: z.string().min(7),
  baseSha: z.string().min(7),
  installationId: z.string().min(1),
  changedWorkflowPaths: z.array(
    z.string().regex(/^\.github\/workflows\/.+\.ya?ml$/u)
  ),
})

export const fixPrCreatePayloadSchema = z.object({
  repositoryId: z.string().min(1),
  installationId: z.string().min(1),
  findingIds: z.array(z.string().min(1)).min(1),
  requestedByUserId: z.string().min(1),
  remediationRunId: z.string().min(1).optional(),
})

export const remediationRunPayloadSchema = z.discriminatedUnion("scope", [
  z.object({
    remediationRunId: z.string().min(1),
    organizationId: z.string().min(1),
    repositoryId: z.string().min(1),
    scope: z.literal("repository"),
    requestedByUserId: z.string().min(1),
  }),
  z.object({
    remediationRunId: z.string().min(1),
    organizationId: z.string().min(1),
    scope: z.literal("organization"),
    requestedByUserId: z.string().min(1),
  }),
])

export const digestWeeklyPayloadSchema = z.object({
  organizationId: z.string().min(1),
})

const findingSummaryInputSchema = z.object({
  title: z.string().min(1),
  ruleKey: ruleKeySchema,
  severity: severitySchema,
  repository: z.string().min(1),
  filePath: z.string().min(1),
  summary: z.string().min(1),
  autofixSupported: z.boolean(),
})

const workflowFindingInputSchema = z.object({
  ruleKey: ruleKeySchema,
  title: z.string().min(1),
  severity: severitySchema,
  status: z.enum(["open", "fixed", "muted", "obsolete"]),
  fingerprint: z.string().min(1),
  summary: z.string().min(1),
  detailsMarkdown: z.string().min(1),
  filePath: z.string().min(1),
  lineStart: z.number().int().nullable(),
  lineEnd: z.number().int().nullable(),
  offendingSnippet: z.string().nullable(),
  autofixSupported: z.boolean(),
  fixMode: fixModeSchema,
  recommendedFix: z.string().min(1),
  semanticLocation: z.string().min(1),
})

export const aiGenerateRequestSchema = z.discriminatedUnion("artifactType", [
  z.object({
    artifactType: z.literal("finding_explainer"),
    model: z.string().optional(),
    finding: workflowFindingInputSchema,
    repositoryFullName: z.string().min(1),
    workflowSnippet: z.string().nullable(),
  }),
  z.object({
    artifactType: z.literal("remediation_plan"),
    model: z.string().optional(),
    finding: workflowFindingInputSchema,
    repositoryFullName: z.string().min(1),
    workflowSnippet: z.string().nullable(),
  }),
  z.object({
    artifactType: z.literal("assisted_remediation"),
    model: z.string().optional(),
    finding: workflowFindingInputSchema,
    repositoryFullName: z.string().min(1),
    workflowSnippet: z.string().nullable(),
  }),
  z.object({
    artifactType: z.literal("pr_review_summary"),
    model: z.string().optional(),
    repositoryFullName: z.string().min(1),
    pullRequestNumber: z.number().int().positive(),
    changedWorkflowPaths: z.array(z.string()),
    findingSummaries: z.array(findingSummaryInputSchema),
    conclusion: z.enum(["success", "failure", "neutral"]),
  }),
  z.object({
    artifactType: z.literal("weekly_digest_summary"),
    model: z.string().optional(),
    organizationName: z.string().min(1),
    newFindingsCount: z.number().int().min(0),
    resolvedFindingsCount: z.number().int().min(0),
    openFixPrCount: z.number().int().min(0),
    topFindings: z.array(findingSummaryInputSchema),
  }),
  z.object({
    artifactType: z.literal("policy_recommendation"),
    model: z.string().optional(),
    organizationName: z.string().min(1),
    findingsByRule: z.record(ruleKeySchema, z.number().int().min(0)),
    currentPolicyModes: z.record(ruleKeySchema, z.string()),
  }),
])

export const aiGeneratePayloadSchema = z.object({
  organizationId: z.string().min(1),
  repositoryId: z.string().min(1).nullable(),
  findingId: z.string().min(1).nullable(),
  artifactType: aiArtifactTypeSchema,
  sourceKey: z.string().min(1),
  request: aiGenerateRequestSchema,
})

export type InstallationSyncPayload = z.infer<
  typeof installationSyncPayloadSchema
>
export type RepoScanPayload = z.infer<typeof repoScanPayloadSchema>
export type PrScanPayload = z.infer<typeof prScanPayloadSchema>
export type FixPrCreatePayload = z.infer<typeof fixPrCreatePayloadSchema>
export type RemediationRunPayload = z.infer<typeof remediationRunPayloadSchema>
export type DigestWeeklyPayload = z.infer<typeof digestWeeklyPayloadSchema>
export type AiGenerateRequest = z.infer<typeof aiGenerateRequestSchema>
export type AiGeneratePayload = z.infer<typeof aiGeneratePayloadSchema>

export const defaultWeeklyDigestPattern = "0 0 9 * * 1"

export function createRedisConnection(redisUrl: string): Redis {
  return new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  })
}

export function createActionPinQueues(redisUrl: string) {
  const connection = createRedisConnection(redisUrl)
  const defaultJobOptions = {
    attempts: 4,
    backoff: {
      type: "exponential",
      delay: 5_000,
    },
    removeOnComplete: 1_000,
    removeOnFail: 5_000,
  } as const
  const queueOptions = {
    connection,
    defaultJobOptions,
    skipMetasUpdate: true,
  } satisfies QueueOptions

  return {
    connection,
    installationSync: new Queue<InstallationSyncPayload>(
      queueNames.installationSync,
      {
        ...queueOptions,
      }
    ),
    repoScan: new Queue<RepoScanPayload>(queueNames.repoScan, {
      ...queueOptions,
    }),
    prScan: new Queue<PrScanPayload>(queueNames.prScan, {
      ...queueOptions,
    }),
    fixPrCreate: new Queue<FixPrCreatePayload>(queueNames.fixPrCreate, {
      ...queueOptions,
    }),
    remediationRun: new Queue<RemediationRunPayload>(
      queueNames.remediationRun,
      {
        ...queueOptions,
      }
    ),
    digestWeekly: new Queue<DigestWeeklyPayload>(queueNames.digestWeekly, {
      ...queueOptions,
    }),
    aiGenerate: new Queue<AiGeneratePayload>(queueNames.aiGenerate, {
      ...queueOptions,
    }),
  }
}

export function workflowPathChanged(path: string): boolean {
  return /^\.github\/workflows\/.+\.ya?ml$/u.test(path)
}

export function repoScanJobId(payload: RepoScanPayload): string {
  return queueJobId("repo-scan", payload.repositoryId, payload.scanId)
}

export function prScanJobId(payload: PrScanPayload): string {
  return queueJobId(
    "pr-scan",
    payload.repositoryId,
    payload.pullRequestNumber,
    payload.headSha
  )
}

export function weeklyDigestSchedulerId(organizationId: string): string {
  return queueJobId("weekly-digest", organizationId)
}

export function upsertWeeklyDigestSchedule({
  digestWeeklyQueue,
  organizationId,
  pattern = defaultWeeklyDigestPattern,
}: {
  digestWeeklyQueue: Queue<DigestWeeklyPayload>
  organizationId: string
  pattern?: string
}) {
  return digestWeeklyQueue.upsertJobScheduler(
    weeklyDigestSchedulerId(organizationId),
    { pattern },
    {
      name: queueNames.digestWeekly,
      data: { organizationId },
    }
  )
}

export function queueJobId(...parts: Array<number | string>): string {
  return parts.map((part) => String(part).replaceAll(":", "_")).join("__")
}
