import Stripe from "stripe"

import { type BillingPlan, type BillingStatus } from "@workspace/types"

type StripePlan = Exclude<BillingPlan, "free">

const stripePriceEnvNames = {
  starter: [
    "STRIPE_STARTER_MONTHLY_PRICE_ID",
    "STRIPE_STARTER_ANNUAL_PRICE_ID",
  ],
  team: [
    "STRIPE_TEAM_MONTHLY_PRICE_ID",
    "STRIPE_TEAM_ANNUAL_PRICE_ID",
    "STRIPE_SCALE_MONTHLY_PRICE_ID",
    "STRIPE_SCALE_ANNUAL_PRICE_ID",
  ],
  enterprise: [
    "STRIPE_ENTERPRISE_MONTHLY_PRICE_ID",
    "STRIPE_ENTERPRISE_ANNUAL_PRICE_ID",
  ],
} satisfies Record<StripePlan, string[]>

const stripeProductEnvNames = {
  starter: ["STRIPE_STARTER_PRODUCT_ID"],
  team: ["STRIPE_TEAM_PRODUCT_ID", "STRIPE_SCALE_PRODUCT_ID"],
  enterprise: ["STRIPE_ENTERPRISE_PRODUCT_ID"],
} satisfies Record<StripePlan, string[]>

export type CanonicalSubscriptionInput = {
  createdAt: Date
  currentPeriodEnd: Date
  lastStripeEventCreatedAt: Date | null
  plan: BillingPlan
  status: BillingStatus
}

export type StripeSubscriptionSyncInput = {
  currentPeriodEnd: Date
  organizationId: string
  plan: BillingPlan
  status: BillingStatus
  stripeCustomerId: string
  stripePriceId: string | null
  stripeProductId: string | null
  stripeSubscriptionId: string
}

export class StripeSubscriptionSyncError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "StripeSubscriptionSyncError"
  }
}

export function readStripeId(value: string | { id: string } | null) {
  if (!value) {
    return null
  }

  return typeof value === "string" ? value : value.id
}

export function mapStripeSubscriptionStatus(
  status: Stripe.Subscription.Status
): BillingStatus {
  if (status === "active") {
    return "active"
  }

  if (status === "trialing") {
    return "trialing"
  }

  if (status === "past_due" || status === "unpaid") {
    return "past_due"
  }

  if (status === "canceled") {
    return "canceled"
  }

  return "inactive"
}

export function readCurrentPeriodEnd(subscription: Stripe.Subscription) {
  const currentPeriodEnd =
    subscription.items.data[0]?.current_period_end ??
    subscription.ended_at ??
    subscription.canceled_at ??
    subscription.cancel_at ??
    subscription.trial_end ??
    Math.floor(Date.now() / 1000)

  return new Date(currentPeriodEnd * 1000)
}

export function readSubscriptionPlan(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
): BillingPlan | null {
  const planFromPrice = readPlanFromPrice(subscription, env)

  return planFromPrice
}

function readPlanFromPrice(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv
): BillingPlan | null {
  const activePlans = new Set<BillingPlan>()

  for (const item of subscription.items.data) {
    const plan = readPlanFromSubscriptionItem(item, env)

    if (plan === "conflict") {
      return null
    }

    if (plan) {
      activePlans.add(plan)
    }
  }

  if (activePlans.size !== 1) {
    return null
  }

  return [...activePlans][0] ?? null
}

export function readSubscriptionPriceId(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
) {
  const plan = readSubscriptionPlan(subscription, env)

  return (
    subscription.items.data.find((item) => {
      return readPlanFromSubscriptionItem(item, env) === plan
    })?.price.id ?? null
  )
}

export function readSubscriptionProductId(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
) {
  const plan = readSubscriptionPlan(subscription, env)

  return (
    subscription.items.data
      .map((item) => ({
        plan: readPlanFromSubscriptionItem(item, env),
        productId: readStripeId(item.price.product),
      }))
      .find((item) => item.plan === plan)?.productId ?? null
  )
}

export function getStripeSubscriptionSyncInput(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
): StripeSubscriptionSyncInput | null {
  const organizationId = subscription.metadata.organizationId
  const plan = readSubscriptionPlan(subscription, env)
  const stripeCustomerId = readStripeId(subscription.customer)
  const stripePriceId = readSubscriptionPriceId(subscription, env)
  const stripeProductId = readSubscriptionProductId(subscription, env)
  const hasActionPinMetadata = Boolean(organizationId)

  if (!plan && !hasActionPinMetadata) {
    return null
  }

  if (!organizationId || !isUuid(organizationId)) {
    throw new StripeSubscriptionSyncError(
      "ActionPin Stripe subscription is missing organization metadata"
    )
  }

  if (!plan) {
    throw new StripeSubscriptionSyncError(
      "ActionPin Stripe subscription does not match a configured product or price"
    )
  }

  if (!stripeCustomerId) {
    throw new StripeSubscriptionSyncError(
      "ActionPin Stripe subscription is missing customer information"
    )
  }

  return {
    currentPeriodEnd: readCurrentPeriodEnd(subscription),
    organizationId,
    plan,
    status: mapStripeSubscriptionStatus(subscription.status),
    stripeCustomerId,
    stripePriceId,
    stripeProductId,
    stripeSubscriptionId: subscription.id,
  }
}

export function isStripeEventStale({
  incomingEventCreatedAt,
  lastEventCreatedAt,
}: {
  incomingEventCreatedAt: Date
  lastEventCreatedAt: Date | null
}) {
  return Boolean(
    lastEventCreatedAt &&
    incomingEventCreatedAt.getTime() < lastEventCreatedAt.getTime()
  )
}

export function chooseCanonicalSubscriptionState(
  subscriptions: CanonicalSubscriptionInput[]
): { billingStatus: BillingStatus; plan: BillingPlan } {
  const [canonicalSubscription] = [...subscriptions].sort(
    compareCanonicalSubscriptions
  )

  if (!canonicalSubscription) {
    return {
      billingStatus: "none",
      plan: "free",
    }
  }

  return {
    billingStatus: canonicalSubscription.status,
    plan: canonicalSubscription.plan,
  }
}

function compareCanonicalSubscriptions(
  first: CanonicalSubscriptionInput,
  second: CanonicalSubscriptionInput
) {
  const statusDifference =
    getBillingStatusRank(second.status) - getBillingStatusRank(first.status)

  if (statusDifference !== 0) {
    return statusDifference
  }

  return (
    getCanonicalSortTime(second.lastStripeEventCreatedAt) -
      getCanonicalSortTime(first.lastStripeEventCreatedAt) ||
    second.currentPeriodEnd.getTime() - first.currentPeriodEnd.getTime() ||
    second.createdAt.getTime() - first.createdAt.getTime()
  )
}

function readPlanFromConfiguredValue(
  value: string | null,
  planEnvNames: Record<StripePlan, string[]>,
  env: NodeJS.ProcessEnv
): BillingPlan | null {
  if (!value) {
    return null
  }

  for (const [plan, envNames] of Object.entries(planEnvNames)) {
    if (
      envNames.some((envName) => {
        const configuredValue = env[envName]

        return Boolean(configuredValue && configuredValue === value)
      })
    ) {
      return plan as BillingPlan
    }
  }

  return null
}

function readPlanFromSubscriptionItem(
  item: Stripe.SubscriptionItem,
  env: NodeJS.ProcessEnv
): BillingPlan | "conflict" | null {
  const pricePlan = readPlanFromConfiguredValue(
    item.price.id,
    stripePriceEnvNames,
    env
  )
  const productPlan = readPlanFromConfiguredValue(
    readStripeId(item.price.product),
    stripeProductEnvNames,
    env
  )

  if (pricePlan && productPlan && pricePlan !== productPlan) {
    return "conflict"
  }

  return productPlan ?? pricePlan
}

function getBillingStatusRank(status: BillingStatus) {
  if (status === "active" || status === "trialing") {
    return 4
  }

  if (status === "past_due") {
    return 3
  }

  if (status === "inactive") {
    return 2
  }

  if (status === "canceled") {
    return 1
  }

  return 0
}

function getCanonicalSortTime(value: Date | null) {
  return value?.getTime() ?? 0
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    value
  )
}
