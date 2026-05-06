import { Queue } from "bullmq"
import { Redis } from "ioredis"
import { z } from "zod"

export const queueNames = {
  installationSync: "installation.sync",
  repoScan: "repo.scan",
  prScan: "pr.scan",
  fixPrCreate: "fix-pr.create",
  digestWeekly: "digest.weekly",
  repoRescanScheduled: "repo.rescan.scheduled",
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
  pullRequestNumber: z.number().int().positive(),
  headSha: z.string().min(7),
  baseSha: z.string().min(7),
  installationId: z.string().min(1),
  changedWorkflowPaths: z.array(z.string().regex(/^\.github\/workflows\/.+\.ya?ml$/u)),
})

export const fixPrCreatePayloadSchema = z.object({
  repositoryId: z.string().min(1),
  installationId: z.string().min(1),
  findingIds: z.array(z.string().min(1)).min(1),
  requestedByUserId: z.string().min(1),
})

export const digestWeeklyPayloadSchema = z.object({
  organizationId: z.string().min(1),
})

export type InstallationSyncPayload = z.infer<typeof installationSyncPayloadSchema>
export type RepoScanPayload = z.infer<typeof repoScanPayloadSchema>
export type PrScanPayload = z.infer<typeof prScanPayloadSchema>
export type FixPrCreatePayload = z.infer<typeof fixPrCreatePayloadSchema>
export type DigestWeeklyPayload = z.infer<typeof digestWeeklyPayloadSchema>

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

  return {
    connection,
    installationSync: new Queue<InstallationSyncPayload>(queueNames.installationSync, {
      connection,
      defaultJobOptions,
    }),
    repoScan: new Queue<RepoScanPayload>(queueNames.repoScan, {
      connection,
      defaultJobOptions,
    }),
    prScan: new Queue<PrScanPayload>(queueNames.prScan, {
      connection,
      defaultJobOptions,
    }),
    fixPrCreate: new Queue<FixPrCreatePayload>(queueNames.fixPrCreate, {
      connection,
      defaultJobOptions,
    }),
    digestWeekly: new Queue<DigestWeeklyPayload>(queueNames.digestWeekly, {
      connection,
      defaultJobOptions,
    }),
  }
}

export function workflowPathChanged(path: string): boolean {
  return /^\.github\/workflows\/.+\.ya?ml$/u.test(path)
}

export function repoScanJobId(payload: RepoScanPayload): string {
  return `${payload.repositoryId}:${payload.headSha ?? payload.triggerType}`
}

export function prScanJobId(payload: PrScanPayload): string {
  return `${payload.repositoryId}:pr:${payload.pullRequestNumber}:${payload.headSha}`
}
