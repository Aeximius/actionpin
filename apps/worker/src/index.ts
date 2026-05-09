import { Worker, type WorkerOptions } from "bullmq"

import { parseQueueEnvOrThrow } from "@workspace/config"
import {
  createDb,
  eq,
  installations,
  organizations,
  repositories,
  scans,
} from "@workspace/db"
import {
  aiGeneratePayloadSchema,
  createActionPinQueues,
  createRedisConnection,
  digestWeeklyPayloadSchema,
  fixPrCreatePayloadSchema,
  installationSyncPayloadSchema,
  prScanPayloadSchema,
  queueNames,
  queueJobId,
  remediationRunPayloadSchema,
  repoScanJobId,
  repoScanPayloadSchema,
  type RepoScanPayload,
  upsertWeeklyDigestSchedule,
} from "@workspace/queue"

import {
  processAiGenerate,
  processDigestWeekly,
  processFixPrCreate,
  processInstallationSync,
  processPrScan,
  processRemediationRun,
  processRepoScan,
} from "./processors.js"
import { createResendEmailSender } from "./email.js"

const env = parseQueueEnvOrThrow()
const connection = createRedisConnection(env.REDIS_URL)
const queues = createActionPinQueues(env.REDIS_URL)
const database = createDb(env.DATABASE_URL)

function parsePositiveNumberEnv(name: string, defaultValue: number) {
  const rawValue = process.env[name]

  if (!rawValue) {
    return defaultValue
  }

  const value = Number(rawValue)

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number`)
  }

  return value
}

const workerRedisUsageOptions = {
  drainDelay: parsePositiveNumberEnv(
    "ACTIONPIN_WORKER_DRAIN_DELAY_SECONDS",
    300
  ),
  stalledInterval: parsePositiveNumberEnv(
    "ACTIONPIN_WORKER_STALLED_INTERVAL_MS",
    300_000
  ),
}

function createWorkerOptions(concurrency: number): WorkerOptions {
  return {
    connection,
    concurrency,
    ...workerRedisUsageOptions,
  }
}

function getRequiredEnv(name: string) {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

const dependencies = {
  db: database.db,
  githubAppConfig: {
    appId: getRequiredEnv("GITHUB_APP_ID"),
    clientId: getRequiredEnv("GITHUB_APP_CLIENT_ID"),
    clientSecret: getRequiredEnv("GITHUB_APP_CLIENT_SECRET"),
    privateKey: getRequiredEnv("GITHUB_APP_PRIVATE_KEY"),
  },
  aiConfig: {
    gatewayApiKey: env.AI_GATEWAY_API_KEY,
    generalModel: env.ACTIONPIN_AI_MODEL_GENERAL,
    fastModel: env.ACTIONPIN_AI_MODEL_FAST,
  },
  emailSender: createResendEmailSender({
    emailFrom: getRequiredEnv("EMAIL_FROM"),
    resendApiKey: getRequiredEnv("RESEND_API_KEY"),
  }),
}

async function recoverQueuedRepositoryScans() {
  const queuedScans = await database.db
    .select({
      repositoryId: scans.repositoryId,
      scanId: scans.id,
      installationId: repositories.installationId,
      headSha: scans.headSha,
      triggerType: scans.triggerType,
    })
    .from(scans)
    .innerJoin(repositories, eq(scans.repositoryId, repositories.id))
    .where(eq(scans.status, "queued"))

  if (queuedScans.length === 0) {
    return
  }

  await Promise.all(
    queuedScans.map((scan) => {
      const payload: RepoScanPayload = {
        repositoryId: scan.repositoryId,
        scanId: scan.scanId,
        installationId: scan.installationId,
        headSha: scan.headSha ?? undefined,
        triggerType: scan.triggerType,
      }

      return queues.repoScan.add("repo.scan", payload, {
        jobId: repoScanJobId(payload),
      })
    })
  )

  console.info("Recovered queued repository scans", {
    scanCount: queuedScans.length,
  })
}

async function scheduleWeeklyDigestForOrganization(organizationId: string) {
  await upsertWeeklyDigestSchedule({
    digestWeeklyQueue: queues.digestWeekly,
    organizationId,
    pattern: env.ACTIONPIN_WEEKLY_DIGEST_CRON,
  })
}

async function scheduleWeeklyDigestsForActiveOrganizations() {
  const activeOrganizations = await database.db
    .select({ organizationId: organizations.id })
    .from(organizations)
    .innerJoin(
      installations,
      eq(organizations.id, installations.organizationId)
    )
    .where(eq(installations.status, "active"))
    .groupBy(organizations.id)

  await Promise.all(
    activeOrganizations.map((organization) =>
      scheduleWeeklyDigestForOrganization(organization.organizationId)
    )
  )

  console.info("Weekly digest schedules upserted", {
    organizationCount: activeOrganizations.length,
  })
}

try {
  await recoverQueuedRepositoryScans()
} catch (error) {
  console.error("Could not recover queued repository scans", {
    error: error instanceof Error ? error.message : "Unknown error",
  })
}

try {
  await scheduleWeeklyDigestsForActiveOrganizations()
} catch (error) {
  console.error("Could not schedule weekly digests", {
    error: error instanceof Error ? error.message : "Unknown error",
  })
}

const workers = [
  new Worker(
    queueNames.installationSync,
    async (job) => {
      const result = await processInstallationSync(
        installationSyncPayloadSchema.parse(job.data),
        dependencies
      )

      await Promise.all([
        scheduleWeeklyDigestForOrganization(result.organizationId),
        ...result.scanJobs.map((scanJob) => {
          const payload = repoScanPayloadSchema.parse({
            repositoryId: scanJob.repositoryId,
            scanId: scanJob.scanId,
            installationId: scanJob.installationId,
            headSha: scanJob.headSha ?? undefined,
            triggerType: scanJob.triggerType,
          })

          return queues.repoScan.add("repo.scan", payload, {
            jobId: repoScanJobId(payload),
          })
        }),
      ])

      return result
    },
    createWorkerOptions(3)
  ),
  new Worker(
    queueNames.repoScan,
    async (job) => {
      const result = await processRepoScan(
        repoScanPayloadSchema.parse(job.data),
        dependencies
      )

      await Promise.all(
        result.aiJobs.map((aiJob) =>
          queues.aiGenerate.add("ai.generate", aiJob, {
            jobId: queueJobId(aiJob.artifactType, aiJob.sourceKey),
          })
        )
      )

      return result
    },
    createWorkerOptions(5)
  ),
  new Worker(
    queueNames.prScan,
    async (job) =>
      processPrScan(prScanPayloadSchema.parse(job.data), dependencies),
    createWorkerOptions(5)
  ),
  new Worker(
    queueNames.fixPrCreate,
    async (job) =>
      processFixPrCreate(
        fixPrCreatePayloadSchema.parse(job.data),
        dependencies
      ),
    createWorkerOptions(2)
  ),
  new Worker(
    queueNames.remediationRun,
    async (job) =>
      processRemediationRun(
        remediationRunPayloadSchema.parse(job.data),
        dependencies
      ),
    createWorkerOptions(1)
  ),
  new Worker(
    queueNames.digestWeekly,
    async (job) =>
      processDigestWeekly(
        digestWeeklyPayloadSchema.parse(job.data),
        dependencies
      ),
    createWorkerOptions(2)
  ),
  new Worker(
    queueNames.aiGenerate,
    async (job) =>
      processAiGenerate(aiGeneratePayloadSchema.parse(job.data), dependencies),
    createWorkerOptions(2)
  ),
]

for (const worker of workers) {
  worker.on("failed", (job, error) => {
    console.error("ActionPin worker job failed", {
      queue: worker.name,
      jobId: job?.id,
      error: error.message,
    })
  })
}

console.log("ActionPin workers started")
