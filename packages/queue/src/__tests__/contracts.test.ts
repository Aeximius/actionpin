import { describe, expect, it } from "vitest"

import {
  aiGeneratePayloadSchema,
  queueNames,
  repoScanPayloadSchema,
} from "../index.js"

describe("queue contracts", () => {
  it("defines every PRD queue name", () => {
    expect(queueNames).toEqual({
      installationSync: "installation.sync",
      repoScan: "repo.scan",
      prScan: "pr.scan",
      fixPrCreate: "fix-pr.create",
      digestWeekly: "digest.weekly",
      repoRescanScheduled: "repo.rescan.scheduled",
      aiGenerate: "ai.generate",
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

  it("validates AI generation payloads", () => {
    expect(() =>
      aiGeneratePayloadSchema.parse({
        organizationId: "org_123",
        repositoryId: "repo_123",
        findingId: "finding_123",
        artifactType: "finding_explainer",
        sourceKey: "finding:finding_123",
        request: {
          artifactType: "finding_explainer",
          repositoryFullName: "acme/app",
          workflowSnippet: null,
          finding: {
            ruleKey: "missing-explicit-permissions",
            title: "Missing permissions",
            severity: "medium",
            status: "open",
            fingerprint: "fingerprint",
            summary: "No explicit permissions block.",
            detailsMarkdown: "Explicit token permissions are reviewable.",
            filePath: ".github/workflows/ci.yml",
            lineStart: null,
            lineEnd: null,
            offendingSnippet: null,
            autofixSupported: true,
            recommendedFix: "Add contents: read.",
            semanticLocation: "workflow.permissions",
          },
        },
      })
    ).not.toThrow()
  })
})
