import type {
  ActivityLogEntry,
  BillingPlan,
  BillingStatus,
  DashboardOrgSummary,
  FixMode,
  RepositorySummary,
  Severity,
  WorkflowFinding,
} from "@workspace/types"

type SeverityCounts = Record<Severity, number>

type DashboardOrganizationRow = {
  id: string
  githubLogin: string
  displayName: string
  plan: BillingPlan
  billingStatus: BillingStatus
}

type RepositoryRow = {
  id: string
  fullName: string
  defaultBranch: string
  isPrivate: boolean
  isArchived: boolean
}

type LatestScanRow = {
  status: RepositorySummary["scanStatus"]
  completedAt: Date | null
  startedAt: Date | null
  createdAt: Date
}

type FindingRow = {
  ruleKey: WorkflowFinding["ruleKey"]
  title: string
  severity: WorkflowFinding["severity"]
  status: WorkflowFinding["status"]
  fingerprint: string
  summary: string
  detailsMarkdown: string
  filePath: string
  lineStart: number | null
  lineEnd: number | null
  autofixSupported: boolean
}

type ActivityRow = {
  id: string
  eventType: string
  actorType: string
  metadataJson: unknown
  createdAt: Date
}

const severityWeights: SeverityCounts = {
  low: 2,
  medium: 6,
  high: 12,
  critical: 25,
}

const recommendedFixByRuleKey: Record<WorkflowFinding["ruleKey"], string> = {
  "unpinned-third-party-action":
    "Resolve the current action ref to a full commit SHA and replace the mutable ref.",
  "overbroad-permissions":
    "Use least-privilege permissions such as contents: read.",
  "risky-pull-request-target":
    "Move untrusted code execution to pull_request or split privileged labeling/commenting into a separate safe workflow.",
  "long-lived-cloud-credentials":
    "Migrate cloud authentication to GitHub OIDC with short-lived provider-issued credentials.",
  "unsafe-shell-interpolation":
    "Pass untrusted values through environment variables and quote them defensively, or avoid shell execution.",
  "untrusted-actions-in-privileged-jobs":
    "Pin and review the action, isolate it from privileged credentials, or replace it with first-party commands.",
  "missing-explicit-permissions":
    "Add a workflow-level read-only permissions block.",
  "privileged-secret-exposure":
    "Remove secrets from untrusted jobs, split workflows by trust boundary, or require protected environment approvals.",
}

const fixModeByRuleKey: Record<WorkflowFinding["ruleKey"], FixMode> = {
  "unpinned-third-party-action": "deterministic",
  "overbroad-permissions": "deterministic",
  "risky-pull-request-target": "assisted",
  "long-lived-cloud-credentials": "assisted",
  "unsafe-shell-interpolation": "assisted",
  "untrusted-actions-in-privileged-jobs": "manual",
  "missing-explicit-permissions": "deterministic",
  "privileged-secret-exposure": "assisted",
}

export function emptySeverityCounts(): SeverityCounts {
  return {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  }
}

export function calculateRiskScore(findingsBySeverity: SeverityCounts): number {
  const penalty = Object.entries(findingsBySeverity).reduce(
    (totalPenalty, [severity, count]) =>
      totalPenalty + severityWeights[severity as Severity] * count,
    0
  )

  return Math.max(0, 100 - penalty)
}

export function buildDashboardOrgSummary({
  organization,
  repoCount,
  privateRepoCount,
  findingsBySeverity,
  newFindingsThisWeek,
  openFixPrCount,
}: {
  organization: DashboardOrganizationRow
  repoCount: number
  privateRepoCount: number
  findingsBySeverity: SeverityCounts
  newFindingsThisWeek: number
  openFixPrCount: number
}): DashboardOrgSummary {
  return {
    id: organization.id,
    githubLogin: organization.githubLogin,
    displayName: organization.displayName,
    plan: organization.plan,
    billingStatus: organization.billingStatus,
    riskScore: calculateRiskScore(findingsBySeverity),
    repoCount,
    privateRepoCount,
    findingsBySeverity,
    newFindingsThisWeek,
    openFixPrCount,
  }
}

export function buildRepositorySummary({
  repository,
  workflowCount,
  openFindings,
  findingsBySeverity,
  latestScan,
}: {
  repository: RepositoryRow
  workflowCount: number
  openFindings: number
  findingsBySeverity: SeverityCounts
  latestScan: LatestScanRow | null
}): RepositorySummary {
  const lastScannedAt =
    latestScan?.completedAt ??
    latestScan?.startedAt ??
    latestScan?.createdAt ??
    null

  return {
    id: repository.id,
    fullName: repository.fullName,
    defaultBranch: repository.defaultBranch,
    isPrivate: repository.isPrivate,
    isArchived: repository.isArchived,
    riskScore: calculateRiskScore(findingsBySeverity),
    workflowCount,
    openFindings,
    scanStatus: latestScan?.status ?? "queued",
    lastScannedAt: lastScannedAt?.toISOString() ?? null,
  }
}

export function buildWorkflowFinding(finding: FindingRow): WorkflowFinding {
  return {
    ruleKey: finding.ruleKey,
    title: finding.title,
    severity: finding.severity,
    status: finding.status,
    fingerprint: finding.fingerprint,
    summary: finding.summary,
    detailsMarkdown: finding.detailsMarkdown,
    filePath: finding.filePath,
    lineStart: finding.lineStart,
    lineEnd: finding.lineEnd,
    offendingSnippet: null,
    autofixSupported: finding.autofixSupported,
    fixMode: fixModeByRuleKey[finding.ruleKey],
    recommendedFix: recommendedFixByRuleKey[finding.ruleKey],
    semanticLocation: `${finding.ruleKey}:${finding.filePath}:${finding.lineStart ?? "workflow"}`,
  }
}

export function buildActivityLogEntry({
  activity,
  repositoryName,
}: {
  activity: ActivityRow
  repositoryName: string | null
}): ActivityLogEntry {
  return {
    id: activity.id,
    eventType: activity.eventType,
    eventLabel: formatActivityEventLabel(activity.eventType),
    actorType: activity.actorType,
    repositoryName,
    message: readActivityMessage(activity.metadataJson) ?? activity.eventType,
    createdAt: activity.createdAt.toISOString(),
  }
}

function formatActivityEventLabel(eventType: string): string {
  const knownLabels: Record<string, string> = {
    "scan.queued": "Scan queued",
    "scan.running": "Scan running",
    "scan.succeeded": "Scan completed",
    "scan.failed": "Scan failed",
    "installation.synced": "Installation synced",
    "policy.rule_updated": "Policy updated",
    "fix_pr.queued": "Remediation queued",
    "fix_pr.created": "Remediation PR created",
    "fix_pr.failed": "Remediation failed",
  }

  const knownLabel = knownLabels[eventType]

  if (knownLabel) {
    return knownLabel
  }

  return eventType
    .split(".")
    .flatMap((part) => part.split("_"))
    .filter(Boolean)
    .map((part) => capitalizeWord(part))
    .join(" ")
}

function capitalizeWord(value: string) {
  return value.slice(0, 1).toUpperCase() + value.slice(1)
}

function readActivityMessage(metadataJson: unknown): string | null {
  if (
    metadataJson &&
    typeof metadataJson === "object" &&
    "message" in metadataJson &&
    typeof metadataJson.message === "string"
  ) {
    return metadataJson.message
  }

  return null
}
