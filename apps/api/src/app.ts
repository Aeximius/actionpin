import { Hono, type Context } from "hono"
import { logger } from "hono/logger"
import { timingSafeEqual } from "node:crypto"
import { Resend } from "resend"
import Stripe from "stripe"
import { z } from "zod"

import {
  parseGitHubWebhookEnvOrThrow,
  parseQueueEnvOrThrow,
  parseStripeWebhookEnvOrThrow,
} from "@workspace/config"
import {
  chooseCanonicalSubscriptionState,
  formatBillingPlanLabel,
  getStripeSubscriptionSyncInput,
  isStripeEventStale,
  readStripeId,
  renderBillingEmailContent,
  type BillingEmailEventType,
} from "@workspace/billing"
import {
  and,
  asc,
  billingEmailEvents,
  createDb,
  eq,
  findings as dbFindings,
  inArray,
  installations,
  organizationMemberships,
  or,
  organizations,
  repositories,
  scans,
  sql,
  stripeWebhookEvents,
  subscriptions,
  users,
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
  type BillingPlan,
  type BillingStatus,
  defaultOrgPolicy,
  hasPaidPlanAccess,
  isFeatureEnabledForPlan,
  orgPolicySchema,
  repoPolicyOverrideSchema,
  selectPlanEligibleRepositories,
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
  actionPinApiResend?: Resend
}

type BillingNotification = {
  eventType: BillingEmailEventType
  fallbackRecipientEmail: string | null
  subscription: Stripe.Subscription
}

function getApiDb(databaseUrl: string) {
  const globalForDb = globalThis as ApiDbGlobal

  globalForDb.actionPinApiDb ??= createDb(databaseUrl)
  return globalForDb.actionPinApiDb.db
}

function getResendClient(resendApiKey: string) {
  const globalForResend = globalThis as ApiDbGlobal

  globalForResend.actionPinApiResend ??= new Resend(resendApiKey)
  return globalForResend.actionPinApiResend
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    value
  )
}

function isAuthorizedInternalApiRequest(c: Context) {
  const expectedToken = process.env.ACTIONPIN_INTERNAL_API_TOKEN
  const authHeader = c.req.header("authorization")
  const suppliedToken =
    c.req.header("x-actionpin-internal-token") ??
    (authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length)
      : null)

  if (!expectedToken || !suppliedToken) {
    return false
  }

  const expectedBuffer = Buffer.from(expectedToken)
  const suppliedBuffer = Buffer.from(suppliedToken)

  if (expectedBuffer.length !== suppliedBuffer.length) {
    return false
  }

  return timingSafeEqual(expectedBuffer, suppliedBuffer)
}

function isDemoApiEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ACTIONPIN_ENABLE_DEMO_API === "true"
  )
}

function isDemoApiEndpoint(method: string, path: string) {
  return (
    (method === "GET" && path === "/api/me") ||
    (method === "GET" && path === "/api/orgs") ||
    (method === "GET" && /^\/api\/orgs\/[^/]+$/u.test(path)) ||
    (method === "GET" && /^\/api\/orgs\/[^/]+\/repos$/u.test(path)) ||
    (method === "GET" && /^\/api\/repos\/[^/]+$/u.test(path)) ||
    (method === "GET" && /^\/api\/repos\/[^/]+\/findings$/u.test(path)) ||
    (method === "GET" && /^\/api\/orgs\/[^/]+\/policy$/u.test(path)) ||
    (method === "PUT" && /^\/api\/orgs\/[^/]+\/policy$/u.test(path)) ||
    (method === "PUT" &&
      /^\/api\/repos\/[^/]+\/policy-override$/u.test(path)) ||
    (method === "GET" && /^\/api\/orgs\/[^/]+\/activity$/u.test(path)) ||
    (method === "GET" && /^\/api\/orgs\/[^/]+\/billing$/u.test(path)) ||
    (method === "POST" && /^\/api\/orgs\/[^/]+\/billing\/checkout$/u.test(path))
  )
}

type ApiDb = ReturnType<typeof getApiDb>
type ApiTransaction = Parameters<Parameters<ApiDb["transaction"]>[0]>[0]
type ApiDbExecutor = ApiDb | ApiTransaction

async function syncStripeSubscription({
  db,
  eventCreatedAt,
  subscription,
}: {
  db: ApiDbExecutor
  eventCreatedAt: Date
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
        lastStripeEventCreatedAt: eventCreatedAt,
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
    db,
    organizationId: syncInput.organizationId,
    plan: canonicalSubscription.plan,
    billingStatus: canonicalSubscription.billingStatus,
  })
}

async function sendBillingNotification({
  appUrl,
  db,
  emailFrom,
  notification,
  resendApiKey,
}: {
  appUrl: string
  db: ApiDb
  emailFrom: string
  notification: BillingNotification
  resendApiKey: string
}) {
  const syncInput = getStripeSubscriptionSyncInput(notification.subscription)

  if (!syncInput) {
    return
  }

  const recipientEmail =
    notification.fallbackRecipientEmail ??
    (await getBillingManagerRecipientEmail(db, syncInput.organizationId))

  if (!recipientEmail) {
    console.warn("Skipping billing email without a recipient", {
      eventType: notification.eventType,
      organizationId: syncInput.organizationId,
      stripeSubscriptionId: syncInput.stripeSubscriptionId,
    })
    return
  }

  const emailEvent = await reserveBillingEmailEvent({
    db,
    eventType: notification.eventType,
    organizationId: syncInput.organizationId,
    recipientEmail,
    stripeSubscriptionId: syncInput.stripeSubscriptionId,
  })

  if (!emailEvent) {
    return
  }

  try {
    const organizationName = await getOrganizationDisplayName(
      db,
      syncInput.organizationId
    )
    const { html, subject, text } = await renderBillingEmailContent({
      details: {
        actionUrl: `${appUrl}/billing`,
        amountLabel: getSubscriptionAmountLabel(notification.subscription),
        currentPeriodEnd:
          notification.eventType === "cancellation_confirmation"
            ? (syncInput.cancelAt ?? syncInput.currentPeriodEnd)
            : syncInput.currentPeriodEnd,
        intervalLabel: getSubscriptionIntervalLabel(notification.subscription),
        organizationName,
        planLabel: formatBillingPlanLabel(syncInput.plan),
      },
      eventType: notification.eventType,
    })
    const { error } = await getResendClient(resendApiKey).emails.send({
      from: emailFrom,
      to: recipientEmail,
      subject,
      text,
      html,
      tags: [
        { name: "category", value: "billing" },
        { name: "billing_event", value: notification.eventType },
      ],
    })

    if (error) {
      throw new Error(error.message)
    }

    await db
      .update(billingEmailEvents)
      .set({
        status: "sent",
        sentAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(eq(billingEmailEvents.id, emailEvent.id))
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown billing email error"

    await db
      .update(billingEmailEvents)
      .set({
        status: "failed",
        errorMessage: errorMessage.slice(0, 1000),
        updatedAt: sql`now()`,
      })
      .where(eq(billingEmailEvents.id, emailEvent.id))

    console.error("Billing email delivery failed", {
      error: errorMessage,
      eventType: notification.eventType,
      recipientEmail,
      stripeSubscriptionId: syncInput.stripeSubscriptionId,
    })
  }
}

async function reserveBillingEmailEvent({
  db,
  eventType,
  organizationId,
  recipientEmail,
  stripeSubscriptionId,
}: {
  db: ApiDb
  eventType: BillingEmailEventType
  organizationId: string
  recipientEmail: string
  stripeSubscriptionId: string
}) {
  const [insertedEvent] = await db
    .insert(billingEmailEvents)
    .values({
      organizationId,
      stripeSubscriptionId,
      eventType,
      sentTo: recipientEmail,
      status: "pending",
    })
    .onConflictDoNothing()
    .returning({ id: billingEmailEvents.id })

  if (insertedEvent) {
    return insertedEvent
  }

  const [existingEvent] = await db
    .select({
      id: billingEmailEvents.id,
      status: billingEmailEvents.status,
    })
    .from(billingEmailEvents)
    .where(
      and(
        eq(billingEmailEvents.stripeSubscriptionId, stripeSubscriptionId),
        eq(billingEmailEvents.eventType, eventType)
      )
    )
    .limit(1)

  if (existingEvent?.status !== "failed") {
    return null
  }

  const [retryEvent] = await db
    .update(billingEmailEvents)
    .set({
      errorMessage: null,
      sentTo: recipientEmail,
      status: "pending",
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(billingEmailEvents.id, existingEvent.id),
        eq(billingEmailEvents.status, "failed")
      )
    )
    .returning({ id: billingEmailEvents.id })

  return retryEvent ?? null
}

async function getOrganizationDisplayName(db: ApiDb, organizationId: string) {
  const [organization] = await db
    .select({ displayName: organizations.displayName })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)

  return organization?.displayName ?? "your workspace"
}

async function getBillingManagerRecipientEmail(
  db: ApiDb,
  organizationId: string
) {
  const [billingManager] = await db
    .select({ email: users.email })
    .from(organizationMemberships)
    .innerJoin(users, eq(organizationMemberships.userId, users.id))
    .where(
      and(
        eq(organizationMemberships.organizationId, organizationId),
        inArray(organizationMemberships.role, ["owner", "admin"])
      )
    )
    .orderBy(asc(users.email))
    .limit(1)

  return billingManager?.email ?? null
}

function getSubscriptionAmountLabel(subscription: Stripe.Subscription) {
  const price = subscription.items.data[0]?.price
  const amount = price?.unit_amount

  if (!price || amount === null || amount === undefined) {
    return null
  }

  return new Intl.NumberFormat("en-US", {
    currency: price.currency.toUpperCase(),
    style: "currency",
  }).format(amount / 100)
}

function getSubscriptionIntervalLabel(subscription: Stripe.Subscription) {
  const recurring = subscription.items.data[0]?.price.recurring

  if (!recurring) {
    return null
  }

  if (recurring.interval_count === 1) {
    return `/ ${recurring.interval}`
  }

  return `/ ${recurring.interval_count} ${recurring.interval}s`
}

async function updateOrganizationRepositoryEntitlements({
  db,
  organizationId,
  plan,
  billingStatus,
}: {
  db: ApiDbExecutor
  organizationId: string
  plan: BillingPlan
  billingStatus: BillingStatus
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
  const selection = selectPlanEligibleRepositories({
    plan,
    billingStatus,
    repositories: repositoryRows,
  })
  const eligibleRepositoryIds = new Set(
    selection.eligibleRepositories.map((repository) => repository.id)
  )

  await Promise.all(
    repositoryRows.map((repository) =>
      db
        .update(repositories)
        .set({
          scanEnabled: eligibleRepositoryIds.has(repository.id),
          updatedAt: sql`now()`,
        })
        .where(eq(repositories.id, repository.id))
    )
  )
}

async function isRepositoryEligibleForPlan({
  db,
  repositoryId,
}: {
  db: ApiDbExecutor
  repositoryId: string
}) {
  const [repository] = await db
    .select({
      organizationId: repositories.organizationId,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
      isPrivate: repositories.isPrivate,
      scanEnabled: repositories.scanEnabled,
    })
    .from(repositories)
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(eq(repositories.id, repositoryId))
    .limit(1)

  if (!repository) {
    return false
  }

  if (!repository.scanEnabled) {
    return false
  }

  if (
    repository.isPrivate &&
    !hasPaidPlanAccess({
      plan: repository.plan,
      billingStatus: repository.billingStatus,
    })
  ) {
    return false
  }

  return true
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
        plan: organizations.plan,
        billingStatus: organizations.billingStatus,
      })
      .from(repositories)
      .innerJoin(
        organizations,
        eq(repositories.organizationId, organizations.id)
      )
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

    if (
      !(await isRepositoryEligibleForPlan({
        db,
        repositoryId: repository.id,
      })) ||
      !isFeatureEnabledForPlan({
        plan: repository.plan,
        billingStatus: repository.billingStatus,
        feature: "prGuardrailsEnabled",
      })
    ) {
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
  const env = parseStripeWebhookEnvOrThrow()
  const stripe = new Stripe(env.STRIPE_SECRET_KEY)
  const payload = await c.req.text()
  const signature = c.req.header("stripe-signature")

  if (!signature) {
    return c.json({ error: "Missing Stripe signature" }, 400)
  }

  let event: Stripe.Event

  try {
    event = await stripe.webhooks.constructEventAsync(
      payload,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    )
  } catch (error) {
    return c.json(
      {
        error: "Invalid Stripe webhook signature",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      400
    )
  }

  const db = getApiDb(env.DATABASE_URL)
  const eventCreatedAt = new Date(event.created * 1000)

  try {
    const result = await db.transaction(async (tx) => {
      const notifications: BillingNotification[] = []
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
        return { duplicate: true, notifications }
      }

      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session
        const subscriptionId = readStripeId(session.subscription)

        if (subscriptionId) {
          const subscription =
            await stripe.subscriptions.retrieve(subscriptionId)
          await syncStripeSubscription({
            db: tx,
            eventCreatedAt,
            subscription,
          })
          notifications.push({
            eventType: "purchase_confirmation",
            fallbackRecipientEmail:
              session.customer_details?.email ?? session.customer_email ?? null,
            subscription,
          })
        }
      }

      if (
        event.type === "customer.subscription.created" ||
        event.type === "customer.subscription.updated" ||
        event.type === "customer.subscription.deleted"
      ) {
        const subscription = event.data.object as Stripe.Subscription

        await syncStripeSubscription({
          db: tx,
          eventCreatedAt,
          subscription,
        })

        if (
          event.type === "customer.subscription.updated" &&
          subscription.cancel_at_period_end
        ) {
          notifications.push({
            eventType: "cancellation_confirmation",
            fallbackRecipientEmail: null,
            subscription,
          })
        }
      }

      return { duplicate: false, notifications }
    })

    await Promise.all(
      result.notifications.map((notification) =>
        sendBillingNotification({
          appUrl: env.APP_URL,
          db,
          emailFrom: env.EMAIL_FROM,
          notification,
          resendApiKey: env.RESEND_API_KEY,
        })
      )
    )

    return c.json({ duplicate: result.duplicate, event: event.type, ok: true })
  } catch (error) {
    console.error("Stripe webhook processing failed", {
      error: error instanceof Error ? error.message : "Unknown error",
      eventId: event.id,
      eventType: event.type,
    })

    return c.json({ error: "Stripe webhook processing failed" }, 500)
  }
})

app.use("/api/*", async (c, next) => {
  const path = new URL(c.req.url).pathname

  if (process.env.NODE_ENV !== "production") {
    if (isDemoApiEndpoint(c.req.method, path) && !isDemoApiEnabled()) {
      return c.json({ error: "Demo API is not enabled" }, 404)
    }

    await next()
    return
  }

  const isRealQueueEndpoint =
    (c.req.method === "POST" && /^\/api\/repos\/[^/]+\/scan$/u.test(path)) ||
    (c.req.method === "POST" &&
      /^\/api\/findings\/[^/]+\/create-fix-pr$/u.test(path)) ||
    (c.req.method === "POST" && path === "/api/pr/changed-paths")

  if (!isRealQueueEndpoint) {
    return c.json({ error: "Endpoint is not enabled in production" }, 404)
  }

  if (!isAuthorizedInternalApiRequest(c)) {
    return c.json({ error: "Unauthorized" }, 401)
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
    ? demoRepositories.filter((repo) =>
        repo.fullName.toLowerCase().includes(search)
      )
    : demoRepositories

  return c.json({ repositories, page: 1, pageSize: repositories.length })
})

app.get("/api/repos/:repoId", (c) => {
  const repo = demoRepositories.find(
    (candidate) => candidate.id === c.req.param("repoId")
  )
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
    eligibleAutoFixes: demoFindings.filter(
      (finding) => finding.autofixSupported
    ).length,
    scanHistory: [
      {
        id: "scan_3",
        status: "succeeded",
        triggerType: "manual",
        completedAt: new Date().toISOString(),
      },
      {
        id: "scan_2",
        status: "succeeded",
        triggerType: "pull_request",
        completedAt: new Date(Date.now() - 86_400_000).toISOString(),
      },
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

  if (
    !(await isRepositoryEligibleForPlan({
      db,
      repositoryId: repository.repositoryId,
    }))
  ) {
    return c.json(
      { error: "Repository is outside the current plan limits" },
      403
    )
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
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(
      and(
        eq(dbFindings.status, "open"),
        isUuid(findingId)
          ? or(
              eq(dbFindings.id, findingId),
              eq(dbFindings.fingerprint, findingId)
            )
          : eq(dbFindings.fingerprint, findingId)
      )
    )
    .limit(1)

  if (!finding) {
    return c.json({ error: "Open finding not found" }, 404)
  }

  if (
    !(await isRepositoryEligibleForPlan({
      db,
      repositoryId: finding.repositoryId,
    })) ||
    !isFeatureEnabledForPlan({
      plan: finding.plan,
      billingStatus: finding.billingStatus,
      feature: "fixPrEnabled",
    })
  ) {
    return c.json(
      { error: "Remediation PRs are not available on the current plan" },
      403
    )
  }

  const queues = createActionPinQueues(env.REDIS_URL)
  const payload = fixPrCreatePayloadSchema.parse({
    repositoryId: finding.repositoryId,
    installationId: finding.installationId,
    findingIds: [finding.id],
    requestedByUserId: c.req.header("x-actionpin-user-id") ?? "api",
  })
  await queues.fixPrCreate.add("fix-pr.create", payload, {
    jobId: queueJobId(
      "fix",
      payload.repositoryId,
      payload.findingIds.join(",")
    ),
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

app.get("/api/orgs/:orgId/activity", (c) =>
  c.json({ activity: demoActivities })
)

app.get("/api/orgs/:orgId/billing", (c) =>
  c.json({
    plan: demoOrgSummary.plan,
    status: demoOrgSummary.billingStatus,
    privateRepoScanningEnabled: ["active", "trialing"].includes(
      demoOrgSummary.billingStatus
    ),
    checkoutAvailable: true,
  })
)

app.post("/api/orgs/:orgId/billing/checkout", (c) =>
  c.json({
    checkoutUrl: `https://billing.stripe.com/p/session/demo_${c.req.param("orgId")}`,
  })
)

app.post("/api/pr/changed-paths", async (c) => {
  const { paths } = z
    .object({ paths: z.array(z.string()) })
    .parse(await c.req.json())
  return c.json({ workflowPaths: paths.filter(workflowPathChanged) })
})

export { app }
