import { describe, expect, it } from "vitest"

import {
  formatBillingStatus,
  getBillingStatusMeta,
} from "../billing-status"

describe("billing status formatting", () => {
  it("maps the none status to a user-friendly label", () => {
    expect(formatBillingStatus("none")).toBe("No subscription")
  })

  it("describes the free-plan state clearly", () => {
    expect(getBillingStatusMeta("none")).toMatchObject({
      description:
        "This workspace is currently on the free plan with no paid subscription.",
      headline: "No active subscription",
      tone: "neutral",
    })
  })
})
