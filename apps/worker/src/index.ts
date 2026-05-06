import { Worker } from "bullmq"

import { parseQueueEnvOrThrow } from "@workspace/config"
import {
  createRedisConnection,
  digestWeeklyPayloadSchema,
  fixPrCreatePayloadSchema,
  installationSyncPayloadSchema,
  prScanPayloadSchema,
  queueNames,
  repoScanPayloadSchema,
} from "@workspace/queue"

import {
  processDigestWeekly,
  processFixPrCreate,
  processInstallationSync,
  processPrScan,
  processRepoScan,
} from "./processors.js"

const env = parseQueueEnvOrThrow()
const connection = createRedisConnection(env.REDIS_URL)

const workers = [
  new Worker(
    queueNames.installationSync,
    async (job) => processInstallationSync(installationSyncPayloadSchema.parse(job.data)),
    { connection, concurrency: 3 }
  ),
  new Worker(
    queueNames.repoScan,
    async (job) => processRepoScan(repoScanPayloadSchema.parse(job.data)),
    { connection, concurrency: 5 }
  ),
  new Worker(
    queueNames.prScan,
    async (job) => processPrScan(prScanPayloadSchema.parse(job.data)),
    { connection, concurrency: 5 }
  ),
  new Worker(
    queueNames.fixPrCreate,
    async (job) => processFixPrCreate(fixPrCreatePayloadSchema.parse(job.data)),
    { connection, concurrency: 2 }
  ),
  new Worker(
    queueNames.digestWeekly,
    async (job) => processDigestWeekly(digestWeeklyPayloadSchema.parse(job.data)),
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
