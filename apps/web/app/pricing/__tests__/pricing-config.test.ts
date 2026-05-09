import { afterEach, describe, expect, it, vi } from "vitest"

import {
  getPlanStripePriceId,
  getPricingPlan,
  getPricingPlans,
  isPricingInterval,
} from "../pricing-config"

describe("pricing config", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("builds the four requested plans without exposing Stripe price ids", () => {
    vi.stubEnv("STRIPE_TEAM_MONTHLY_PRICE_ID", "price_team_monthly")

    const plans = getPricingPlans()
    const enterprisePlan = plans.find((plan) => plan.id === "enterprise")

    expect(plans.map((plan) => plan.squareCount)).toEqual([1, 2, 3, 4])
    expect(plans.find((plan) => plan.id === "starter")?.name).toBe("Starter")
    expect(plans.find((plan) => plan.id === "team")?.isBestValue).toBe(true)
    expect(enterprisePlan?.contactHref).toBe("/pricing#contact")
    expect(
      plans.find((plan) => plan.id === "team")?.prices.monthly.checkoutHref
    ).toBe("/api/billing/checkout?plan=team&interval=monthly")
    expect(
      plans.find((plan) => plan.id === "team")?.prices.monthly.checkoutHref
    ).not.toContain("price_team_monthly")
    expect(
      plans.find((plan) => plan.id === "team")?.prices.monthly.displayAmount
    ).toBe("$99")
  })

  it("reads Stripe price ids server-side", () => {
    vi.stubEnv("STRIPE_TEAM_ANNUAL_PRICE_ID", "price_team_annual")

    expect(getPlanStripePriceId("team", "annual")).toBe("price_team_annual")
  })

  it("supports legacy scale Stripe price id environment variables", () => {
    vi.stubEnv("STRIPE_SCALE_ANNUAL_PRICE_ID", "price_scale_annual")

    expect(getPlanStripePriceId("team", "annual")).toBe("price_scale_annual")
  })

  it("falls back to USD when currency configuration is invalid", () => {
    vi.stubEnv("ACTIONPIN_PRICING_CURRENCY", "not-a-currency")
    vi.stubEnv("ACTIONPIN_TEAM_MONTHLY_AMOUNT_CENTS", "12345")

    expect(getPricingPlan("team")?.prices.monthly.displayAmount).toBe("$123.45")
  })

  it("validates billing intervals", () => {
    expect(isPricingInterval("monthly")).toBe(true)
    expect(isPricingInterval("annual")).toBe(true)
    expect(isPricingInterval("weekly")).toBe(false)
  })
})
