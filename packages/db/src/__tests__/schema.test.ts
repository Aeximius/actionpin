import { describe, expect, it } from "vitest"

import {
  remediationRunFindings,
  remediationRuns,
  remediationRunScopeEnum,
  remediationRunStatusEnum,
  stripeWebhookEvents,
  subscriptions,
} from "../schema.js"

describe("remediation run schema", () => {
  it("exports remediation run tables and enums", () => {
    expect(remediationRunStatusEnum.enumValues).toEqual([
      "queued",
      "running",
      "succeeded",
      "partial",
      "failed",
      "skipped",
      "blocked",
    ])
    expect(remediationRunScopeEnum.enumValues).toEqual([
      "repository",
      "organization",
    ])
    expect(remediationRuns).toBeDefined()
    expect(remediationRunFindings).toBeDefined()
  })

  it("exports Stripe billing safety tables and columns", () => {
    expect(subscriptions.stripePriceId).toBeDefined()
    expect(subscriptions.stripeProductId).toBeDefined()
    expect(subscriptions.lastStripeEventCreatedAt).toBeDefined()
    expect(stripeWebhookEvents).toBeDefined()
  })
})
