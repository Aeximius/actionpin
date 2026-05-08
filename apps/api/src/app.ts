import { Hono } from "hono"
import { logger } from "hono/logger"
import { z } from "zod"

import {
  parseGitHubWebhookEnvOrThrow,
  parseQueueEnvOrThrow,
} from "@workspace/config"
import {
  and,
  createDb,
  eq,
  findings as dbFindings,
  installations,
  or,
  repositories,
  scans,
} from "@workspace/db"
import { verifyWebhookSignature } from "@workspace/github"
import {
  createActionPinQueues,
  fixPrCreatePayloadSchema,
  queueJobId,
  prScanPayloadSchema,
  repoScanPayloadSchema,
  workflowPathChanged,
} from "@workspace/queue"
import {
  defaultOrgPolicy,
  orgPolicySchema,
  repoPolicyOverrideSchema,
} from "@workspace/types"

import {
  demoActivities,
  demoFindings,
  demoOrgSummary,
  demoRepositories,
} from "./demo-data.js"

const app = new Hono()

type ApiDbGlobal = typeof globalThis & {
  actionPinApiDb?: ReturnType<typeof createDb>
}

function getApiDb(databaseUrl: string) {
  const globalForDb = globalThis as ApiDbGlobal

  globalForDb.actionPinApiDb ??= createDb(databaseUrl)
  return globalForDb.actionPinApiDb.db
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    value
  )
}

app.use(logger())

app.get("/health", (c) =>
  c.json({
    ok: true,
    service: "actionpin-api",
    checkedAt: new Date().toISOString(),
  })
)

app.post("/webhooks/github", async (c) => {
  const env = parseGitHubWebhookEnvOrThrow()
  const payload = await c.req.text()
  const signature = c.req.header("x-hub-signature-256") ?? null
  const event = c.req.header("x-github-event") ?? "unknown"
  const deliveryId = c.req.header("x-github-delivery") ?? crypto.randomUUID()

  const isValid = await verifyWebhookSignature({
    payload,
    secret: env.GITHUB_WEBHOOK_SECRET,
    signature,
  })

  if (!isValid) {
    return c.json({ error: "Invalid GitHub webhook signature" }, 401)
  }

  const body = JSON.parse(payload) as Record<string, unknown>
  const queues = createActionPinQueues(env.REDIS_URL)

  if (event === "installation" || event === "installation_repositories") {
    const installation = z.object({ id: z.number() }).parse(body.installation)
    await queues.installationSync.add(
      "installation.sync",
      {
        installationId: String(installation.id),
        githubInstallationId: installation.id,
        organizationId: String(installation.id),
        trigger: event === "installation" ? "created" : "repositories_added",
      },
      { jobId: queueJobId(event, deliveryId) }
    )
  }

  if (event === "pull_request") {
    const pullRequestPayload = z
      .object({
        installation: z.object({ id: z.number() }),
        repository: z.object({ id: z.number() }),
        action: z.string(),
        pull_request: z.object({
          number: z.number(),
          head: z.object({ sha: z.string() }),
          base: z.object({ sha: z.string() }),
        }),
      })
      .parse(body)

    if (
      !["opened", "reopened", "ready_for_review", "synchronize"].includes(
        pullRequestPayload.action
      )
    ) {
      await queues.connection.quit()
      return c.json({ ok: true, event, deliveryId, queued: false })
    }

    const db = getApiDb(env.DATABASE_URL)
    const [repository] = await db
      .select({
        id: repositories.id,
        installationId: repositories.installationId,
      })
      .from(repositories)
      .where(eq(repositories.githubRepoId, pullRequestPayload.repository.id))
      .limit(1)

    if (!repository) {
      console.warn("Skipping PR webhook for unsynced repository", {
        githubRepoId: pullRequestPayload.repository.id,
        deliveryId,
      })
      await queues.connection.quit()
      return c.json({ ok: true, event, deliveryId, queued: false })
    }

    const [scan] = await db
      .insert(scans)
      .values({
        repositoryId: repository.id,
        triggerType: "pull_request",
        status: "queued",
        headSha: pullRequestPayload.pull_request.head.sha,
        githubEventId: deliveryId,
      })
      .returning({ id: scans.id })

    if (!scan) {
      await queues.connection.quit()
      return c.json({ error: "Could not create pull request scan" }, 500)
    }

    await queues.prScan.add(
      "pr.scan",
      prScanPayloadSchema.parse({
        repositoryId: repository.id,
        scanId: scan.id,
        pullRequestNumber: pullRequestPayload.pull_request.number,
        headSha: pullRequestPayload.pull_request.head.sha,
        baseSha: pullRequestPayload.pull_request.base.sha,
        installationId: repository.installationId,
        changedWorkflowPaths: [],
      }),
      { jobId: queueJobId("pr", deliveryId) }
    )
  }

  await queues.connection.quit()
  return c.json({ ok: true, event, deliveryId })
})

app.post("/webhooks/stripe", async (c) => {
  const payload = await c.req.text()
  return c.json({ ok: true, received: payload.length > 0 })
})

app.use("/api/*", async (c, next) => {
  if (process.env.NODE_ENV !== "production") {
    await next()
    return
  }

  const path = new URL(c.req.url).pathname
  const isRealQueueEndpoint =
    (c.req.method === "POST" && /^\/api\/repos\/[^/]+\/scan$/u.test(path)) ||
    (c.req.method === "POST" &&
      /^\/api\/findings\/[^/]+\/create-fix-pr$/u.test(path)) ||
    (c.req.method === "POST" && path === "/api/pr/changed-paths")

  if (!isRealQueueEndpoint) {
    return c.json({ error: "Endpoint is not enabled in production" }, 404)
  }

  await next()
})

app.get("/api/me", (c) =>
  c.json({
    user: {
      id: "user_demo",
      name: "ActionPin Admin",
      email: "admin@example.com",
    },
    organizations: [demoOrgSummary],
  })
)

app.get("/api/orgs", (c) => c.json({ organizations: [demoOrgSummary] }))
app.get("/api/orgs/:orgId", (c) => c.json(demoOrgSummary))

app.get("/api/orgs/:orgId/repos", (c) => {
  const search = c.req.query("search")?.toLowerCase()
  const repositories = search
    ? demoRepositories.filter((repo) => repo.fullName.toLowerCase().includes(search))
    : demoRepositories

  return c.json({ repositories, page: 1, pageSize: repositories.length })
})

app.get("/api/repos/:repoId", (c) => {
  const repo = demoRepositories.find((candidate) => candidate.id === c.req.param("repoId"))
  if (!repo) {
    return c.json({ error: "Repository not found" }, 404)
  }

  return c.json({
    ...repo,
    findingsByRule: demoFindings.reduce<Record<string, typeof demoFindings>>(
      (groupedFindings, finding) => ({
        ...groupedFindings,
        [finding.ruleKey]: [
          ...(groupedFindings[finding.ruleKey] ?? []),
          finding,
        ],
      }),
      {}
    ),
    eligibleAutoFixes: demoFindings.filter((finding) => finding.autofixSupported).length,
    scanHistory: [
      { id: "scan_3", status: "succeeded", triggerType: "manual", completedAt: new Date().toISOString() },
      { id: "scan_2", status: "succeeded", triggerType: "pull_request", completedAt: new Date(Date.now() - 86_400_000).toISOString() },
    ],
  })
})

app.get("/api/repos/:repoId/findings", (c) => {
  const severity = c.req.query("severity")
  const autofixSupported = c.req.query("autofixSupported")
  const findings = demoFindings.filter((finding) => {
    if (severity && finding.severity !== severity) {
      return false
    }
    if (autofixSupported === "true" && !finding.autofixSupported) {
      return false
    }
    return true
  })

  return c.json({ findings, page: 1, pageSize: findings.length })
})

app.post("/api/repos/:repoId/scan", async (c) => {
  const env = parseQueueEnvOrThrow()
  const db = getApiDb(env.DATABASE_URL)
  const [repository] = await db
    .select({
      repositoryId: repositories.id,
      installationId: repositories.installationId,
    })
    .from(repositories)
    .innerJoin(installations, eq(repositories.installationId, installations.id))
    .where(eq(repositories.id, c.req.param("repoId")))
    .limit(1)

  if (!repository) {
    return c.json({ error: "Repository not found" }, 404)
  }

  const [scan] = await db
    .insert(scans)
    .values({
      repositoryId: repository.repositoryId,
      triggerType: "manual",
      status: "queued",
    })
    .returning({ id: scans.id })

  if (!scan) {
    return c.json({ error: "Could not create scan" }, 500)
  }

  const queues = createActionPinQueues(env.REDIS_URL)
  const payload = repoScanPayloadSchema.parse({
    repositoryId: repository.repositoryId,
    scanId: scan.id,
    installationId: repository.installationId,
    triggerType: "manual",
  })
  await queues.repoScan.add("repo.scan", payload, {
    jobId: queueJobId(payload.repositoryId, payload.scanId),
  })
  await queues.connection.quit()

  return c.json({ queued: true, scanId: payload.scanId }, 202)
})

app.post("/api/findings/:findingId/create-fix-pr", async (c) => {
  const env = parseQueueEnvOrThrow()
  const db = getApiDb(env.DATABASE_URL)
  const findingId = c.req.param("findingId")
  const [finding] = await db
    .select({
      id: dbFindings.id,
      repositoryId: dbFindings.repositoryId,
      installationId: repositories.installationId,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .where(
      and(
        eq(dbFindings.status, "open"),
        isUuid(findingId)
          ? or(eq(dbFindings.id, findingId), eq(dbFindings.fingerprint, findingId))
          : eq(dbFindings.fingerprint, findingId)
      )
    )
    .limit(1)

  if (!finding) {
    return c.json({ error: "Open finding not found" }, 404)
  }

  const queues = createActionPinQueues(env.REDIS_URL)
  const payload = fixPrCreatePayloadSchema.parse({
    repositoryId: finding.repositoryId,
    installationId: finding.installationId,
    findingIds: [finding.id],
    requestedByUserId: c.req.header("x-actionpin-user-id") ?? "api",
  })
  await queues.fixPrCreate.add("fix-pr.create", payload, {
    jobId: queueJobId("fix", payload.repositoryId, payload.findingIds.join(",")),
  })
  await queues.connection.quit()

  return c.json({ queued: true }, 202)
})

app.get("/api/orgs/:orgId/policy", (c) => c.json(defaultOrgPolicy))
app.put("/api/orgs/:orgId/policy", async (c) => {
  const policy = orgPolicySchema.parse(await c.req.json())
  return c.json(policy)
})

app.put("/api/repos/:repoId/policy-override", async (c) => {
  const override = repoPolicyOverrideSchema.parse(await c.req.json())
  return c.json(override)
})

app.get("/api/orgs/:orgId/activity", (c) => c.json({ activity: demoActivities }))

app.get("/api/orgs/:orgId/billing", (c) =>
  c.json({
    plan: demoOrgSummary.plan,
    status: demoOrgSummary.billingStatus,
    privateRepoScanningEnabled: demoOrgSummary.billingStatus === "active",
    checkoutAvailable: true,
  })
)

app.post("/api/orgs/:orgId/billing/checkout", (c) =>
  c.json({
    checkoutUrl: `https://billing.stripe.com/p/session/demo_${c.req.param("orgId")}`,
  })
)

app.post("/api/pr/changed-paths", async (c) => {
  const { paths } = z.object({ paths: z.array(z.string()) }).parse(await c.req.json())
  return c.json({ workflowPaths: paths.filter(workflowPathChanged) })
})

export { app }
