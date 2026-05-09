import { describe, expect, it } from "vitest"
import type Stripe from "stripe"

import {
  mapStripeSubscriptionStatus,
  readSubscriptionPlan,
} from "../billing.js"

function buildSubscription({
  metadata = {},
  priceId,
  status = "active",
}: {
  metadata?: Record<string, string>
  priceId?: string
  status?: Stripe.Subscription.Status
}) {
  return {
    metadata,
    status,
    items: {
      data: priceId
        ? [
            {
              current_period_end: 1_900_000_000,
              price: { id: priceId },
            },
          ]
        : [],
    },
  } as Stripe.Subscription
}

describe("Stripe billing helpers", () => {
  it("prefers the subscription item price over stale metadata", () => {
    const subscription = buildSubscription({
      metadata: { planId: "starter" },
      priceId: "price_team_monthly",
    })

    expect(
      readSubscriptionPlan(subscription, {
        STRIPE_TEAM_MONTHLY_PRICE_ID: "price_team_monthly",
      })
    ).toBe("team")
  })

  it("supports legacy scale price ids for the team plan", () => {
    const subscription = buildSubscription({
      priceId: "price_scale_annual",
    })

    expect(
      readSubscriptionPlan(subscription, {
        STRIPE_SCALE_ANNUAL_PRICE_ID: "price_scale_annual",
      })
    ).toBe("team")
  })

  it("falls back to metadata when price ids are unavailable", () => {
    const subscription = buildSubscription({
      metadata: { planId: "enterprise" },
    })

    expect(readSubscriptionPlan(subscription, {})).toBe("enterprise")
  })

  it("normalizes unpaid Stripe subscriptions as past due", () => {
    expect(mapStripeSubscriptionStatus("unpaid")).toBe("past_due")
  })
})
