import { describe, expect, it } from "vitest"

import { queueNames, repoScanPayloadSchema } from "../index.js"

describe("queue contracts", () => {
  it("defines every PRD queue name", () => {
    expect(queueNames).toEqual({
      installationSync: "installation.sync",
      repoScan: "repo.scan",
      prScan: "pr.scan",
      fixPrCreate: "fix-pr.create",
      digestWeekly: "digest.weekly",
      repoRescanScheduled: "repo.rescan.scheduled",
    })
  })

  it("validates repo scan payloads", () => {
    expect(() =>
      repoScanPayloadSchema.parse({
        repositoryId: "repo_123",
        scanId: "scan_123",
        installationId: "inst_123",
        triggerType: "manual",
      })
    ).not.toThrow()

    expect(() =>
      repoScanPayloadSchema.parse({
        repositoryId: "repo_123",
        scanId: "scan_123",
        installationId: "inst_123",
        triggerType: "unknown",
      })
    ).toThrow()
  })
})
