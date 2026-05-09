import { describe, expect, it } from "vitest"

import {
  remediationRunFindings,
  remediationRuns,
  remediationRunScopeEnum,
  remediationRunStatusEnum,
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
})
