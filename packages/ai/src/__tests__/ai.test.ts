import { describe, expect, it } from "vitest"

import {
  buildAiSourceKey,
  evaluateAiAvailability,
  generateAiArtifact,
  hashAiInput,
} from "../index.js"

const baseFinding = {
  ruleKey: "risky-pull-request-target",
  title: "Risky pull_request_target workflow",
  severity: "high",
  status: "open",
  fingerprint: "finding_fingerprint",
  summary: "Workflow executes untrusted pull request code.",
  detailsMarkdown: "pull_request_target runs with base repository privileges.",
  filePath: ".github/workflows/triage.yml",
  lineStart: 4,
  lineEnd: 4,
  offendingSnippet: "pull_request_target",
  autofixSupported: false,
  fixMode: "assisted",
  recommendedFix: "Split privileged and untrusted workflow behavior.",
  semanticLocation: "on.pull_request_target",
} as const

describe("AI availability", () => {
  it("requires a paid active plan", () => {
    expect(
      evaluateAiAvailability({
        plan: "free",
        billingStatus: "active",
        isPrivate: false,
        aiPrivateRepoOptIn: false,
      })
    ).toEqual({ enabled: false, reason: "paid_plan_required" })
  })

  it("requires opt-in for private repositories", () => {
    expect(
      evaluateAiAvailability({
        plan: "team",
        billingStatus: "active",
        isPrivate: true,
        aiPrivateRepoOptIn: false,
      })
    ).toEqual({ enabled: false, reason: "private_repo_opt_in_required" })
  })

  it("allows paid public and opted-in private repositories", () => {
    expect(
      evaluateAiAvailability({
        plan: "starter",
        billingStatus: "trialing",
        isPrivate: false,
        aiPrivateRepoOptIn: false,
      })
    ).toEqual({ enabled: true, reason: "available" })

    expect(
      evaluateAiAvailability({
        plan: "team",
        billingStatus: "active",
        isPrivate: true,
        aiPrivateRepoOptIn: true,
      })
    ).toEqual({ enabled: true, reason: "available" })
  })
})

describe("AI artifact helpers", () => {
  it("builds stable source keys", () => {
    expect(
      buildAiSourceKey({
        artifactType: "pr_review_summary",
        repositoryId: "repo_1",
        pullRequestNumber: 12,
        headSha: "abcdef0",
      })
    ).toBe("pr:repo_1:12:abcdef0")
  })

  it("hashes input independent of object key order", () => {
    expect(hashAiInput({ b: 1, a: 2 })).toBe(hashAiInput({ a: 2, b: 1 }))
  })

  it("generates deterministic fallback artifacts without a gateway key", async () => {
    const artifact = await generateAiArtifact(
      {
        artifactType: "remediation_plan",
        finding: baseFinding,
        repositoryFullName: "acme/app",
        workflowSnippet: "pull_request_target",
      },
      { gatewayApiKey: "" }
    )

    expect(artifact.usedFallback).toBe(true)
    expect(artifact.structuredJson).toMatchObject({
      confidence: "medium",
    })
    expect(artifact.contentMarkdown).toContain("Manual steps")
  })
})
