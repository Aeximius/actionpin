import Stripe from "stripe"

import {
  billingPlanSchema,
  type BillingPlan,
  type BillingStatus,
} from "@workspace/types"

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
} satisfies Record<Exclude<BillingPlan, "free">, string[]>

export function readStripeId(
  value:
    | string
    | Stripe.DeletedCustomer
    | Stripe.Customer
    | Stripe.Subscription
    | null
) {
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
    Math.floor(Date.now() / 1000)

  return new Date(currentPeriodEnd * 1000)
}

export function readSubscriptionPlan(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
): BillingPlan | null {
  const planFromPrice = readPlanFromPrice(subscription, env)

  if (planFromPrice) {
    return planFromPrice
  }

  const parsedPlan = billingPlanSchema.safeParse(subscription.metadata.planId)

  return parsedPlan.success && parsedPlan.data !== "free"
    ? parsedPlan.data
    : null
}

function readPlanFromPrice(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv
): BillingPlan | null {
  const activePriceIds = new Set(
    subscription.items.data
      .map((item) => item.price.id)
      .filter((priceId): priceId is string => Boolean(priceId))
  )

  for (const [plan, envNames] of Object.entries(stripePriceEnvNames)) {
    if (
      envNames.some((envName) => {
        const priceId = env[envName]

        return Boolean(priceId && activePriceIds.has(priceId))
      })
    ) {
      return plan as BillingPlan
    }
  }

  return null
}
