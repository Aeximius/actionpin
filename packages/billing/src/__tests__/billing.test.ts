import { describe, expect, it } from "vitest"
import type Stripe from "stripe"

import {
  chooseCanonicalSubscriptionState,
  getStripeSubscriptionSyncInput,
  isStripeEventStale,
  mapStripeSubscriptionStatus,
  renderBillingEmailContent,
  readSubscriptionPlan,
} from "../index.js"

function buildSubscription({
  customer = "cus_test",
  id = "sub_test",
  metadata = {},
  priceId,
  productId,
  status = "active",
}: {
  customer?: string
  id?: string
  metadata?: Record<string, string>
  priceId?: string
  productId?: string
  status?: Stripe.Subscription.Status
}) {
  return {
    customer,
    id,
    metadata,
    status,
    items: {
      data: priceId
        ? [
            {
              current_period_end: 1_900_000_000,
              price: { id: priceId, product: productId },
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

  it("does not fall back to metadata when configured price ids are unavailable", () => {
    const subscription = buildSubscription({
      metadata: { planId: "enterprise" },
    })

    expect(readSubscriptionPlan(subscription, {})).toBeNull()
  })

  it("normalizes unpaid Stripe subscriptions as past due", () => {
    expect(mapStripeSubscriptionStatus("unpaid")).toBe("past_due")
  })

  it("requires configured Stripe price ids instead of trusting metadata", () => {
    const subscription = buildSubscription({
      metadata: { planId: "team" },
      priceId: "price_unknown",
    })

    expect(readSubscriptionPlan(subscription, {})).toBeNull()
  })

  it("fails closed when configured Stripe product and price ids disagree", () => {
    const subscription = buildSubscription({
      priceId: "price_starter_monthly",
      productId: "prod_team",
    })

    expect(
      readSubscriptionPlan(subscription, {
        STRIPE_STARTER_MONTHLY_PRICE_ID: "price_starter_monthly",
        STRIPE_TEAM_PRODUCT_ID: "prod_team",
      })
    ).toBeNull()
  })

  it("rejects ActionPin subscriptions that cannot be tied to an organization", () => {
    const subscription = buildSubscription({
      priceId: "price_team_monthly",
    })

    expect(() =>
      getStripeSubscriptionSyncInput(subscription, {
        STRIPE_TEAM_MONTHLY_PRICE_ID: "price_team_monthly",
      })
    ).toThrow("missing organization metadata")
  })

  it("builds sync input for configured paid subscription prices", () => {
    const organizationId = "123e4567-e89b-12d3-a456-426614174000"
    const subscription = buildSubscription({
      metadata: { organizationId },
      priceId: "price_team_monthly",
    })

    expect(
      getStripeSubscriptionSyncInput(subscription, {
        STRIPE_TEAM_MONTHLY_PRICE_ID: "price_team_monthly",
      })
    ).toMatchObject({
      organizationId,
      plan: "team",
      status: "active",
      stripeCustomerId: "cus_test",
      stripePriceId: "price_team_monthly",
      stripeSubscriptionId: "sub_test",
    })
  })

  it("keeps cancellation-at-period-end subscriptions active in sync input", () => {
    const organizationId = "123e4567-e89b-12d3-a456-426614174000"
    const subscription = buildSubscription({
      metadata: { organizationId },
      priceId: "price_team_monthly",
    })
    subscription.cancel_at_period_end = true
    subscription.cancel_at = 1_900_000_000

    expect(
      getStripeSubscriptionSyncInput(subscription, {
        STRIPE_TEAM_MONTHLY_PRICE_ID: "price_team_monthly",
      })
    ).toMatchObject({
      cancelAt: new Date(1_900_000_000 * 1000),
      cancelAtPeriodEnd: true,
      plan: "team",
      status: "active",
    })
  })

  it("ignores stale subscription events for the same Stripe subscription", () => {
    expect(
      isStripeEventStale({
        incomingEventCreatedAt: new Date("2026-01-01T00:00:00Z"),
        lastEventCreatedAt: new Date("2026-01-01T00:00:01Z"),
      })
    ).toBe(true)
  })

  it("keeps an active subscription as canonical when an old duplicate is canceled", () => {
    expect(
      chooseCanonicalSubscriptionState([
        {
          createdAt: new Date("2026-01-01T00:00:00Z"),
          currentPeriodEnd: new Date("2026-02-01T00:00:00Z"),
          lastStripeEventCreatedAt: new Date("2026-01-02T00:00:00Z"),
          plan: "starter",
          status: "canceled",
        },
        {
          createdAt: new Date("2026-01-03T00:00:00Z"),
          currentPeriodEnd: new Date("2026-02-03T00:00:00Z"),
          lastStripeEventCreatedAt: new Date("2026-01-03T00:00:00Z"),
          plan: "team",
          status: "active",
        },
      ])
    ).toEqual({
      billingStatus: "active",
      plan: "team",
    })
  })

  it("renders styled billing cancellation email content", async () => {
    const email = await renderBillingEmailContent({
      details: {
        actionUrl: "https://actionpin.dev/billing",
        amountLabel: "$99.00",
        currentPeriodEnd: new Date("2030-03-17T00:00:00.000Z"),
        intervalLabel: "/ month",
        organizationName: "Acme Engineering",
        planLabel: "Team",
      },
      eventType: "cancellation_confirmation",
    })

    expect(email.subject).toContain("cancellation")
    expect(email.html).toContain("Your cancellation is scheduled")
    expect(email.text).toContain("No further subscription payments")
  })
})
