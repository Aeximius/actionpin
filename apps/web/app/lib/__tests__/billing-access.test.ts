import { describe, expect, it } from "vitest"

import {
  isBillingManagerRole,
  shouldUseBillingPortalForCheckout,
} from "../data-access"

describe("billing access safety", () => {
  it("only lets owner and admin roles manage billing", () => {
    expect(isBillingManagerRole("owner")).toBe(true)
    expect(isBillingManagerRole("admin")).toBe(true)
    expect(isBillingManagerRole("viewer")).toBe(false)
  })

  it("sends existing paid or payment-recovery subscriptions to the portal", () => {
    expect(shouldUseBillingPortalForCheckout("active")).toBe(true)
    expect(shouldUseBillingPortalForCheckout("trialing")).toBe(true)
    expect(shouldUseBillingPortalForCheckout("past_due")).toBe(true)
    expect(shouldUseBillingPortalForCheckout("canceled")).toBe(false)
    expect(shouldUseBillingPortalForCheckout("inactive")).toBe(false)
    expect(shouldUseBillingPortalForCheckout("none")).toBe(false)
  })
})
