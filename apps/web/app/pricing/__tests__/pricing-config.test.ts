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
    vi.stubEnv("STRIPE_SCALE_MONTHLY_PRICE_ID", "price_scale_monthly")

    const plans = getPricingPlans()

    expect(plans.map((plan) => plan.squareCount)).toEqual([1, 2, 3, 4])
    expect(plans.find((plan) => plan.id === "starter")?.isDecoy).toBe(true)
    expect(plans.find((plan) => plan.id === "scale")?.isBestValue).toBe(true)
    expect(
      plans.find((plan) => plan.id === "scale")?.prices.monthly.checkoutHref
    ).toBe("/api/billing/checkout?plan=scale&interval=monthly")
    expect(
      plans.find((plan) => plan.id === "scale")?.prices.monthly.checkoutHref
    ).not.toContain("price_scale_monthly")
  })

  it("reads Stripe price ids server-side", () => {
    vi.stubEnv("STRIPE_SCALE_ANNUAL_PRICE_ID", "price_scale_annual")

    expect(getPlanStripePriceId("scale", "annual")).toBe("price_scale_annual")
  })

  it("falls back to USD when currency configuration is invalid", () => {
    vi.stubEnv("ACTIONPIN_PRICING_CURRENCY", "not-a-currency")
    vi.stubEnv("ACTIONPIN_SCALE_MONTHLY_AMOUNT_CENTS", "12345")

    expect(getPricingPlan("scale")?.prices.monthly.displayAmount).toBe(
      "$123.45"
    )
  })

  it("validates billing intervals", () => {
    expect(isPricingInterval("monthly")).toBe(true)
    expect(isPricingInterval("annual")).toBe(true)
    expect(isPricingInterval("weekly")).toBe(false)
  })
})
