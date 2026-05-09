import { describe, expect, it } from "vitest"

import {
  aiGeneratePayloadSchema,
  defaultWeeklyDigestPattern,
  prScanPayloadSchema,
  queueNames,
  remediationRunPayloadSchema,
  repoScanJobId,
  repoScanPayloadSchema,
  weeklyDigestSchedulerId,
} from "../index.js"

describe("queue contracts", () => {
  it("defines every PRD queue name", () => {
    expect(queueNames).toEqual({
      installationSync: "installation.sync",
      repoScan: "repo.scan",
      prScan: "pr.scan",
      fixPrCreate: "fix-pr.create",
      remediationRun: "remediation.run",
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

  it("uses persisted scan ids for repo scan job deduplication", () => {
    expect(
      repoScanJobId({
        repositoryId: "repo_123",
        scanId: "scan_123",
        installationId: "inst_123",
        triggerType: "manual",
      })
    ).toBe("repo-scan__repo_123__scan_123")
  })

  it("defines a stable weekly digest scheduler contract", () => {
    expect(defaultWeeklyDigestPattern).toBe("0 0 9 * * 1")
    expect(weeklyDigestSchedulerId("org:123")).toBe("weekly-digest__org_123")
  })

  it("validates pull request scan payloads with an optional persisted scan id", () => {
    expect(() =>
      prScanPayloadSchema.parse({
        repositoryId: "repo_123",
        scanId: "scan_123",
        pullRequestNumber: 42,
        headSha: "abcdef1",
        baseSha: "1234567",
        installationId: "inst_123",
        changedWorkflowPaths: [".github/workflows/ci.yml"],
      })
    ).not.toThrow()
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
            fixMode: "deterministic",
            recommendedFix: "Add contents: read.",
            semanticLocation: "workflow.permissions",
          },
        },
      })
    ).not.toThrow()
  })

  it("validates remediation run payloads for repo and organization scopes", () => {
    expect(() =>
      remediationRunPayloadSchema.parse({
        remediationRunId: "run_123",
        organizationId: "org_123",
        repositoryId: "repo_123",
        scope: "repository",
        requestedByUserId: "user_123",
      })
    ).not.toThrow()

    expect(() =>
      remediationRunPayloadSchema.parse({
        remediationRunId: "run_456",
        organizationId: "org_123",
        scope: "organization",
        requestedByUserId: "user_123",
      })
    ).not.toThrow()
  })
})
