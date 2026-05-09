import type {
  ActivityLogEntry,
  DashboardOrgSummary,
  RepositorySummary,
  WorkflowFinding,
} from "@workspace/types"

export const demoOrgSummary: DashboardOrgSummary = {
  id: "org_demo",
  githubLogin: "acme-labs",
  displayName: "Acme Labs",
  plan: "team",
  billingStatus: "active",
  riskScore: 62,
  repoCount: 12,
  privateRepoCount: 8,
  findingsBySeverity: {
    low: 2,
    medium: 7,
    high: 5,
    critical: 1,
  },
  newFindingsThisWeek: 4,
  openFixPrCount: 3,
}

export const demoRepositories: RepositorySummary[] = [
  {
    id: "repo_demo",
    fullName: "acme-labs/app",
    defaultBranch: "main",
    isPrivate: true,
    isArchived: false,
    riskScore: 48,
    workflowCount: 6,
    openFindings: 9,
    scanStatus: "succeeded",
    lastScannedAt: new Date().toISOString(),
  },
  {
    id: "repo_docs",
    fullName: "acme-labs/docs",
    defaultBranch: "main",
    isPrivate: false,
    isArchived: false,
    riskScore: 84,
    workflowCount: 2,
    openFindings: 1,
    scanStatus: "succeeded",
    lastScannedAt: new Date(Date.now() - 3_600_000).toISOString(),
  },
  {
    id: "repo_api",
    fullName: "acme-labs/api",
    defaultBranch: "main",
    isPrivate: true,
    isArchived: false,
    riskScore: 31,
    workflowCount: 8,
    openFindings: 14,
    scanStatus: "running",
    lastScannedAt: new Date(Date.now() - 86_400_000).toISOString(),
  },
]

export const demoFindings: WorkflowFinding[] = [
  {
    ruleKey: "unpinned-third-party-action",
    title: "Third-party action is not pinned to a full commit SHA",
    severity: "high",
    status: "open",
    fingerprint: "demo_unpinned",
    summary: "release.yml uses vendor/deploy-action@v1.",
    detailsMarkdown:
      "Mutable tags can be retargeted upstream. Pin this action to a reviewed commit SHA.",
    filePath: ".github/workflows/release.yml",
    lineStart: 19,
    lineEnd: 19,
    offendingSnippet: "- uses: vendor/deploy-action@v1",
    autofixSupported: true,
    fixMode: "deterministic",
    recommendedFix:
      "Resolve v1 to a full SHA and replace the mutable reference.",
    semanticLocation: "uses:vendor/deploy-action@v1",
  },
  {
    ruleKey: "risky-pull-request-target",
    title:
      "pull_request_target combines privileged context with untrusted code",
    severity: "high",
    status: "open",
    fingerprint: "demo_pr_target",
    summary:
      "triage.yml checks out pull request head code in a privileged context.",
    detailsMarkdown:
      "Split untrusted code execution into pull_request and keep privileged comments or labels in a separate workflow.",
    filePath: ".github/workflows/triage.yml",
    lineStart: 3,
    lineEnd: 12,
    offendingSnippet: "on: pull_request_target",
    autofixSupported: false,
    fixMode: "assisted",
    recommendedFix:
      "Avoid executing PR-controlled code under pull_request_target.",
    semanticLocation: "on.pull_request_target",
  },
]

export const demoActivities: ActivityLogEntry[] = [
  {
    id: "act_1",
    eventType: "scan.completed",
    eventLabel: "Scan completed",
    actorType: "worker",
    repositoryName: "acme-labs/app",
    message: "Manual scan completed with 2 new high-severity findings.",
    createdAt: new Date().toISOString(),
  },
  {
    id: "act_2",
    eventType: "fix_pr.opened",
    eventLabel: "Remediation PR opened",
    actorType: "actionpin",
    repositoryName: "acme-labs/docs",
    message: "Opened remediation PR for missing explicit permissions.",
    createdAt: new Date(Date.now() - 7_200_000).toISOString(),
  },
]
