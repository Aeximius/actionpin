import { describe, expect, it } from "vitest"

import { defaultOrgPolicy, resolveRulePolicy } from "../index.js"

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
