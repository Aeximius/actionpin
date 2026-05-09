import { describe, expect, it } from "vitest"

import { summarizeRemediationRunResults } from "../processors.js"

describe("remediation run result summary", () => {
  it("marks a run skipped when deterministic fixes produce no changes", () => {
    expect(
      summarizeRemediationRunResults({
        repositoryCount: 1,
        findingCount: 2,
        results: [{ created: false, reason: "no_changes" }],
      })
    ).toMatchObject({
      status: "skipped",
      pullRequestCount: 0,
      failedCount: 0,
      skippedCount: 1,
    })
  })

  it("marks mixed pull requests and skipped repositories as partial", () => {
    expect(
      summarizeRemediationRunResults({
        repositoryCount: 2,
        findingCount: 4,
        results: [
          { created: true, pullRequestUrl: "https://github.com/acme/app/pull/1" },
          { created: false, reason: "no_changes" },
        ],
      })
    ).toMatchObject({
      status: "partial",
      pullRequestCount: 1,
      failedCount: 0,
      skippedCount: 1,
    })
  })

  it("marks all successful repository pull requests as succeeded", () => {
    expect(
      summarizeRemediationRunResults({
        repositoryCount: 2,
        findingCount: 4,
        results: [
          { created: true, pullRequestUrl: "https://github.com/acme/app/pull/1" },
          { created: true, pullRequestUrl: "https://github.com/acme/api/pull/2" },
        ],
      })
    ).toMatchObject({
      status: "succeeded",
      pullRequestCount: 2,
      failedCount: 0,
      skippedCount: 0,
    })
  })

  it("marks all failed repository attempts as failed", () => {
    expect(
      summarizeRemediationRunResults({
        repositoryCount: 1,
        findingCount: 1,
        results: [{ created: false, reason: "github_error" }],
      })
    ).toMatchObject({
      status: "failed",
      pullRequestCount: 0,
      failedCount: 1,
      skippedCount: 0,
    })
  })
})
