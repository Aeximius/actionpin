import { describe, expect, it } from "vitest"

import {
  defaultOrgPolicy,
  isFeatureEnabledForPlan,
  resolveRulePolicy,
  selectPlanEligibleRepositories,
} from "../index.js"

describe("policy resolution", () => {
  it("enables every MVP rule and blocks only critical findings by default", () => {
    expect(Object.keys(defaultOrgPolicy.rules)).toHaveLength(8)
    expect(
      resolveRulePolicy({
        orgPolicy: defaultOrgPolicy,
        ruleKey: "risky-pull-request-target",
      })
    ).toMatchObject({
      enabled: true,
      severity: "high",
      mode: "warning",
    })
  })

  it("applies repo overrides for enabled, severity, and blocking mode", () => {
    const policy = resolveRulePolicy({
      orgPolicy: defaultOrgPolicy,
      repoOverride: {
        rules: {
          "unpinned-third-party-action": {
            enabled: false,
            severity: "critical",
            mode: "blocking",
          },
        },
        mutedFingerprints: [],
        mutedWorkflowPaths: [],
      },
      ruleKey: "unpinned-third-party-action",
    })

    expect(policy).toMatchObject({
      enabled: false,
      severity: "critical",
      mode: "blocking",
    })
  })
})

describe("plan limits", () => {
  it("allows one public repository and no private repositories on the free plan", () => {
    const selection = selectPlanEligibleRepositories({
      plan: "free",
      billingStatus: "none",
      repositories: [
        { id: "public-1", isPrivate: false },
        { id: "public-2", isPrivate: false },
        { id: "private-1", isPrivate: true },
      ],
    })

    expect(
      selection.eligibleRepositories.map((repository) => repository.id)
    ).toEqual(["public-1"])
    expect(
      selection.ineligibleRepositories.map((entry) => entry.reason)
    ).toEqual(["public_repo_limit_exceeded", "paid_plan_required"])
  })

  it("limits paid private repositories by plan", () => {
    const selection = selectPlanEligibleRepositories({
      plan: "starter",
      billingStatus: "active",
      repositories: [
        { id: "private-1", isPrivate: true },
        { id: "private-2", isPrivate: true },
        { id: "private-3", isPrivate: true },
        { id: "private-4", isPrivate: true },
      ],
    })

    expect(selection.eligibleRepositories).toHaveLength(3)
    expect(selection.ineligibleRepositories[0]?.reason).toBe(
      "private_repo_limit_exceeded"
    )
  })

  it("requires active paid billing for paid-only features", () => {
    expect(
      isFeatureEnabledForPlan({
        plan: "team",
        billingStatus: "past_due",
        feature: "fixPrEnabled",
      })
    ).toBe(false)
  })
})
