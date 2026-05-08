import { describe, expect, it } from "vitest"

import {
  buildActivityLogEntry,
  buildDashboardOrgSummary,
  buildRepositorySummary,
  calculateRiskScore,
  emptySeverityCounts,
} from "../data-mappers"

describe("data mappers", () => {
  it("calculates posture score from severity counts", () => {
    expect(
      calculateRiskScore({
        low: 3,
        medium: 1,
        high: 2,
        critical: 1,
      })
    ).toBe(39)
  })

  it("builds dashboard summaries with zero-filled severity counts", () => {
    const summary = buildDashboardOrgSummary({
      organization: {
        id: "org_1",
        githubLogin: "actionpin",
        displayName: "ActionPin",
        plan: "team",
        billingStatus: "active",
      },
      repoCount: 2,
      privateRepoCount: 1,
      findingsBySeverity: {
        ...emptySeverityCounts(),
        high: 1,
      },
      newFindingsThisWeek: 1,
      openFixPrCount: 2,
    })

    expect(summary).toMatchObject({
      id: "org_1",
      githubLogin: "actionpin",
      displayName: "ActionPin",
      plan: "team",
      billingStatus: "active",
      repoCount: 2,
      privateRepoCount: 1,
      riskScore: 88,
      newFindingsThisWeek: 1,
      openFixPrCount: 2,
    })
    expect(summary.findingsBySeverity).toEqual({
      low: 0,
      medium: 0,
      high: 1,
      critical: 0,
    })
  })

  it("builds repository summaries from repository aggregates", () => {
    const summary = buildRepositorySummary({
      repository: {
        id: "repo_1",
        fullName: "actionpin/web",
        defaultBranch: "main",
        isPrivate: true,
        isArchived: false,
      },
      workflowCount: 4,
      openFindings: 3,
      findingsBySeverity: {
        ...emptySeverityCounts(),
        medium: 2,
        critical: 1,
      },
      latestScan: {
        status: "failed",
        completedAt: null,
        startedAt: new Date("2026-05-06T08:00:00.000Z"),
        createdAt: new Date("2026-05-06T07:55:00.000Z"),
      },
    })

    expect(summary).toEqual({
      id: "repo_1",
      fullName: "actionpin/web",
      defaultBranch: "main",
      isPrivate: true,
      isArchived: false,
      riskScore: 63,
      workflowCount: 4,
      openFindings: 3,
      scanStatus: "failed",
      lastScannedAt: "2026-05-06T08:00:00.000Z",
    })
  })

  it("uses metadata messages for activity rows when available", () => {
    const activity = buildActivityLogEntry({
      activity: {
        id: "act_1",
        eventType: "scan.completed",
        actorType: "worker",
        metadataJson: {
          message: "Scan finished with one finding.",
        },
        createdAt: new Date("2026-05-06T08:00:00.000Z"),
      },
      repositoryName: "actionpin/web",
    })

    expect(activity).toEqual({
      id: "act_1",
      eventType: "scan.completed",
      eventLabel: "Scan Completed",
      actorType: "worker",
      repositoryName: "actionpin/web",
      message: "Scan finished with one finding.",
      createdAt: "2026-05-06T08:00:00.000Z",
    })
  })

  it("formats known activity event types with user-facing labels", () => {
    const activity = buildActivityLogEntry({
      activity: {
        id: "act_2",
        eventType: "scan.succeeded",
        actorType: "worker",
        metadataJson: null,
        createdAt: new Date("2026-05-06T08:00:00.000Z"),
      },
      repositoryName: "actionpin/web",
    })

    expect(activity.eventLabel).toBe("Scan completed")
  })
})
