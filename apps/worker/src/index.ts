import { Worker } from "bullmq"

import { parseQueueEnvOrThrow } from "@workspace/config"
import { createDb } from "@workspace/db"
import {
  aiGeneratePayloadSchema,
  createActionPinQueues,
  createRedisConnection,
  digestWeeklyPayloadSchema,
  fixPrCreatePayloadSchema,
  installationSyncPayloadSchema,
  prScanPayloadSchema,
  queueNames,
  repoScanPayloadSchema,
} from "@workspace/queue"

import {
  processAiGenerate,
  processDigestWeekly,
  processFixPrCreate,
  processInstallationSync,
  processPrScan,
  processRepoScan,
} from "./processors.js"

const env = parseQueueEnvOrThrow()
const connection = createRedisConnection(env.REDIS_URL)
const queues = createActionPinQueues(env.REDIS_URL)
const database = createDb(env.DATABASE_URL)
const dependencies = {
  db: database.db,
  aiConfig: {
    gatewayApiKey: env.AI_GATEWAY_API_KEY,
    generalModel: env.ACTIONPIN_AI_MODEL_GENERAL,
    fastModel: env.ACTIONPIN_AI_MODEL_FAST,
  },
}

const workers = [
  new Worker(
    queueNames.installationSync,
    async (job) => processInstallationSync(installationSyncPayloadSchema.parse(job.data)),
    { connection, concurrency: 3 }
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
            jobId: `${aiJob.artifactType}:${aiJob.sourceKey}`,
          })
        )
      )

      return result
    },
    { connection, concurrency: 5 }
  ),
  new Worker(
    queueNames.prScan,
    async (job) => processPrScan(prScanPayloadSchema.parse(job.data), dependencies),
    { connection, concurrency: 5 }
  ),
  new Worker(
    queueNames.fixPrCreate,
    async (job) => processFixPrCreate(fixPrCreatePayloadSchema.parse(job.data)),
    { connection, concurrency: 2 }
  ),
  new Worker(
    queueNames.digestWeekly,
    async (job) =>
      processDigestWeekly(digestWeeklyPayloadSchema.parse(job.data), dependencies),
    { connection, concurrency: 2 }
  ),
  new Worker(
    queueNames.aiGenerate,
    async (job) => processAiGenerate(aiGeneratePayloadSchema.parse(job.data), dependencies),
    { connection, concurrency: 2 }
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
