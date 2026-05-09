import { describe, expect, it } from "vitest"

import {
  applySupportedFixes,
  buildAssistedRemediation,
  generateFindingFingerprint,
  scanWorkflow,
} from "../index.js"

const repositoryId = "repo_123"
const workflowPath = ".github/workflows/release.yml"

describe("scanWorkflow", () => {
  it("detects unpinned third-party actions, overbroad permissions, missing explicit permissions, and risky pull_request_target", () => {
    const yaml = `name: Release
on:
  pull_request_target:
    types: [opened, synchronize]
permissions: write-all
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: \${{ github.event.pull_request.head.sha }}
      - uses: acme/deploy-action@v1
      - run: echo "\${{ github.event.pull_request.title }}"
`

    const findings = scanWorkflow({
      repositoryId,
      path: workflowPath,
      content: yaml,
    })

    expect(findings.map((finding) => finding.ruleKey)).toEqual(
      expect.arrayContaining([
        "unpinned-third-party-action",
        "overbroad-permissions",
        "risky-pull-request-target",
        "unsafe-shell-interpolation",
        "untrusted-actions-in-privileged-jobs",
      ])
    )
    expect(
      findings.find(
        (finding) => finding.ruleKey === "unpinned-third-party-action"
      )
    ).toMatchObject({
      severity: "high",
      autofixSupported: true,
      fixMode: "deterministic",
      filePath: workflowPath,
      title: "Third-party action is not pinned to a full commit SHA",
    })
    expect(
      findings.find((finding) => finding.ruleKey === "risky-pull-request-target")
    ).toMatchObject({
      fixMode: "assisted",
    })
  })

  it("reports missing explicit permissions for workflows without a permissions block", () => {
    const yaml = `name: CI
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v5
      - uses: vendor/cache-action@main
`

    const findings = scanWorkflow({
      repositoryId,
      path: workflowPath,
      content: yaml,
    })

    expect(findings.map((finding) => finding.ruleKey)).toEqual(
      expect.arrayContaining([
        "missing-explicit-permissions",
        "unpinned-third-party-action",
      ])
    )
  })

  it("generates stable fingerprints for the same semantic issue", () => {
    const first = generateFindingFingerprint({
      repositoryId,
      workflowPath,
      ruleKey: "missing-explicit-permissions",
      semanticLocation: "workflow",
    })
    const second = generateFindingFingerprint({
      repositoryId,
      workflowPath,
      ruleKey: "missing-explicit-permissions",
      semanticLocation: "workflow",
    })

    expect(first).toBe(second)
    expect(first).toHaveLength(64)
  })
})

describe("applySupportedFixes", () => {
  it("adds read-only permissions without reformatting the rest of the workflow", () => {
    const yaml = `name: CI
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: pnpm test
`

    const result = applySupportedFixes({
      content: yaml,
      findings: scanWorkflow({
        repositoryId,
        path: workflowPath,
        content: yaml,
      }),
      resolvedActionShas: {},
    })

    expect(result.changed).toBe(true)
    expect(result.confidence).toBe("high")
    expect(result.applied).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleKey: "missing-explicit-permissions",
          fixMode: "deterministic",
          filePath: workflowPath,
        }),
      ])
    )
    expect(result.filesChanged).toEqual([workflowPath])
    expect(result.content).toContain("permissions:\n  contents: read\n")
    expect(result.content).toContain("      - run: pnpm test")
  })

  it("tightens job-level write-all permissions without weakening explicit read permissions", () => {
    const yaml = `name: Release
on: [push]
permissions:
  contents: read
jobs:
  publish:
    permissions: write-all
    runs-on: ubuntu-latest
    steps:
      - run: npm publish
  test:
    permissions:
      contents: read
    runs-on: ubuntu-latest
    steps:
      - run: pnpm test
`

    const result = applySupportedFixes({
      content: yaml,
      findings: scanWorkflow({
        repositoryId,
        path: workflowPath,
        content: yaml,
      }),
      resolvedActionShas: {},
    })

    expect(result.changed).toBe(true)
    expect(result.content).toContain("  publish:\n    permissions:\n      contents: read\n")
    expect(result.content).toContain("  test:\n    permissions:\n      contents: read\n")
    expect(result.applied).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleKey: "overbroad-permissions",
          confidence: "high",
        }),
      ])
    )
  })

  it("pins third-party action refs only when a resolved SHA is supplied", () => {
    const yaml = `name: CI
on: [push]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: vendor/cache-action@v1
`
    const findings = scanWorkflow({
      repositoryId,
      path: workflowPath,
      content: yaml,
    })

    const unresolved = applySupportedFixes({
      content: yaml,
      findings,
      resolvedActionShas: {},
    })
    const resolved = applySupportedFixes({
      content: yaml,
      findings,
      resolvedActionShas: {
        "vendor/cache-action@v1":
          "0123456789abcdef0123456789abcdef01234567",
      },
    })

    expect(unresolved.changed).toBe(false)
    expect(unresolved.skipped).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleKey: "unpinned-third-party-action",
          reason: "unresolved_action_ref",
        }),
      ])
    )
    expect(resolved.content).toContain(
      "vendor/cache-action@0123456789abcdef0123456789abcdef01234567"
    )
    expect(resolved.applied).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleKey: "unpinned-third-party-action",
          assumption: expect.stringContaining("resolved"),
        }),
      ])
    )
  })

  it("builds an assisted remediation pack for pull_request_target risks", () => {
    const yaml = `name: PR
on: pull_request_target
permissions: write-all
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: \${{ github.event.pull_request.head.sha }}
`
    const finding = scanWorkflow({
      repositoryId,
      path: workflowPath,
      content: yaml,
    }).find((candidate) => candidate.ruleKey === "risky-pull-request-target")

    expect(finding).toBeDefined()
    expect(
      buildAssistedRemediation({
        finding: finding!,
        repositoryFullName: "acme/app",
      })
    ).toMatchObject({
      fixMode: "assisted",
      confidence: "medium",
      targetArchitecture: expect.stringContaining("split"),
      validationSteps: expect.arrayContaining([
        expect.stringContaining("pull request"),
      ]),
    })
  })
})
