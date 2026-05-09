import { createHash } from "node:crypto"
import { parse } from "yaml"

import {
  type ApplySupportedFixesResult,
  type AssistedRemediation,
  type FixConfidence,
  type RuleDefinition,
  type RuleKey,
  type WorkflowFinding,
} from "@workspace/types"

export interface ScanWorkflowInput {
  repositoryId: string
  path: string
  content: string
}

export interface FingerprintInput {
  repositoryId: string
  workflowPath: string
  ruleKey: RuleKey
  semanticLocation: string
}

export interface ApplySupportedFixesInput {
  content: string
  findings: WorkflowFinding[]
  resolvedActionShas: Record<string, string>
}

interface ActionUse {
  value: string
  owner: string
  repo: string
  ref: string
  line: number
  jobName: string | null
  snippet: string
}

export const ruleDefinitions: Record<RuleKey, RuleDefinition> = {
  "unpinned-third-party-action": {
    ruleKey: "unpinned-third-party-action",
    title: "Third-party action is not pinned to a full commit SHA",
    severity: "high",
    description: "Detects third-party GitHub Actions referenced by mutable tags.",
    whyItMatters:
      "Mutable action tags can be retargeted by an upstream maintainer or compromised account, changing CI/CD behavior without a repository diff.",
    detectionLogic:
      "Find uses: owner/repo@ref where owner is not GitHub-maintained and ref is not a 40-character SHA.",
    autofixSupported: true,
    fixMode: "deterministic",
    recommendedFix:
      "Resolve the current action ref to a full commit SHA and replace the mutable ref.",
    references: [
      "https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions",
    ],
  },
  "overbroad-permissions": {
    ruleKey: "overbroad-permissions",
    title: "Workflow grants overbroad token permissions",
    severity: "high",
    description: "Detects write-all or broad GitHub token permissions.",
    whyItMatters:
      "Broad GITHUB_TOKEN scopes increase blast radius when a workflow step or action is compromised.",
    detectionLogic:
      "Find workflow or job permissions set to write-all or broad write scopes.",
    autofixSupported: true,
    fixMode: "deterministic",
    recommendedFix: "Use least-privilege permissions such as contents: read.",
    references: [
      "https://docs.github.com/en/actions/security-guides/automatic-token-authentication",
    ],
  },
  "risky-pull-request-target": {
    ruleKey: "risky-pull-request-target",
    title: "pull_request_target combines privileged context with untrusted code",
    severity: "high",
    description:
      "Detects pull_request_target workflows that check out or execute PR-controlled code.",
    whyItMatters:
      "pull_request_target runs with base repository privileges and can expose write tokens or secrets to attacker-controlled code.",
    detectionLogic:
      "Find pull_request_target with checkout of PR head, write permissions, secrets, or PR-controlled run commands.",
    autofixSupported: false,
    fixMode: "assisted",
    recommendedFix:
      "Move untrusted code execution to pull_request or split privileged labeling/commenting into a separate safe workflow.",
    references: [
      "https://securitylab.github.com/resources/github-actions-preventing-pwn-requests/",
    ],
  },
  "long-lived-cloud-credentials": {
    ruleKey: "long-lived-cloud-credentials",
    title: "Workflow appears to use long-lived cloud credentials",
    severity: "high",
    description:
      "Detects static AWS, GCP, or Azure credential patterns where OIDC is usually safer.",
    whyItMatters:
      "Long-lived credentials can be exfiltrated from CI logs, third-party actions, or compromised workflows.",
    detectionLogic:
      "Find common static cloud credential secret names and cloud auth action patterns.",
    autofixSupported: false,
    fixMode: "assisted",
    recommendedFix:
      "Migrate cloud authentication to GitHub OIDC with short-lived provider-issued credentials.",
    references: [
      "https://docs.github.com/en/actions/deployment/security-hardening-your-deployments/configuring-openid-connect-in-cloud-providers",
    ],
  },
  "unsafe-shell-interpolation": {
    ruleKey: "unsafe-shell-interpolation",
    title: "User-controlled GitHub context is interpolated into shell",
    severity: "medium",
    description:
      "Detects PR titles, branch names, inputs, or other user-controlled values inside run commands.",
    whyItMatters:
      "Untrusted values interpolated directly into shell commands can lead to command injection.",
    detectionLogic:
      "Find run commands containing github.event pull request fields, ref names, or inputs interpolation.",
    autofixSupported: false,
    fixMode: "assisted",
    recommendedFix:
      "Pass untrusted values through environment variables and quote them defensively, or avoid shell execution.",
    references: [
      "https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions",
    ],
  },
  "untrusted-actions-in-privileged-jobs": {
    ruleKey: "untrusted-actions-in-privileged-jobs",
    title: "Untrusted action runs inside a privileged job",
    severity: "critical",
    description:
      "Detects third-party actions in jobs that publish, deploy, use write permissions, or access sensitive credentials.",
    whyItMatters:
      "A third-party action in a privileged job can abuse tokens or deployment credentials available to that job.",
    detectionLogic:
      "Find third-party uses in jobs with deployment/publish naming, write permissions, or secrets.",
    autofixSupported: false,
    fixMode: "manual",
    recommendedFix:
      "Pin and review the action, isolate it from privileged credentials, or replace it with first-party commands.",
    references: [
      "https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions",
    ],
  },
  "missing-explicit-permissions": {
    ruleKey: "missing-explicit-permissions",
    title: "Workflow does not declare explicit token permissions",
    severity: "medium",
    description: "Detects workflows with no top-level permissions block.",
    whyItMatters:
      "Explicit permissions make token scope reviewable and prevent defaults from drifting broader than expected.",
    detectionLogic: "Find workflows without a workflow-level permissions key.",
    autofixSupported: true,
    fixMode: "deterministic",
    recommendedFix: "Add a workflow-level read-only permissions block.",
    references: [
      "https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions#permissions",
    ],
  },
  "privileged-secret-exposure": {
    ruleKey: "privileged-secret-exposure",
    title: "Secrets may be exposed to an untrusted workflow context",
    severity: "critical",
    description:
      "Detects secrets usage in workflows triggered by external or partially untrusted events.",
    whyItMatters:
      "Secrets available to workflows influenced by external contributors can be leaked through commands, logs, or actions.",
    detectionLogic:
      "Find secrets interpolation in pull_request_target or similarly privileged external event workflows.",
    autofixSupported: false,
    fixMode: "assisted",
    recommendedFix:
      "Remove secrets from untrusted jobs, split workflows by trust boundary, or require protected environment approvals.",
    references: [
      "https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions",
    ],
  },
}

export function scanWorkflow(input: ScanWorkflowInput): WorkflowFinding[] {
  try {
    parse(input.content)
  } catch {
    return []
  }

  const lines = input.content.split("\n")
  const findings: WorkflowFinding[] = []
  const actionUses = findActionUses(lines)
  const hasWorkflowPermissions = lines.some((line) => /^permissions\s*:/u.test(line))
  const hasWriteAll = lines.findIndex((line) => /^\s*permissions\s*:\s*write-all\s*$/u.test(line))
  const hasPullRequestTarget = /\bpull_request_target\b/u.test(input.content)
  const hasWritePermission =
    hasWriteAll >= 0 || /^\s*[a-z-]+\s*:\s*write\s*$/mu.test(input.content)
  const hasSecretUsage = /\bsecrets\.[A-Z0-9_]+\b/u.test(input.content)

  if (!hasWorkflowPermissions) {
    findings.push(
      createFinding({
        input,
        ruleKey: "missing-explicit-permissions",
        semanticLocation: "workflow.permissions",
        lineStart: null,
        snippet: null,
      })
    )
  }

  if (hasWriteAll >= 0 || /^\s*[a-z-]+\s*:\s*write\s*$/mu.test(input.content)) {
    findings.push(
      createFinding({
        input,
        ruleKey: "overbroad-permissions",
        semanticLocation: "workflow.permissions",
        lineStart: Math.max(hasWriteAll + 1, 1),
        snippet: hasWriteAll >= 0 ? lines[hasWriteAll]?.trim() ?? null : null,
      })
    )
  }

  for (const actionUse of actionUses) {
    if (!isGithubMaintainedAction(actionUse.owner) && !isFullSha(actionUse.ref)) {
      findings.push(
        createFinding({
          input,
          ruleKey: "unpinned-third-party-action",
          semanticLocation: `uses:${actionUse.value}`,
          lineStart: actionUse.line,
          snippet: actionUse.snippet,
        })
      )
    }
  }

  if (hasPullRequestTarget && (checksOutPullRequestHead(input.content) || hasWritePermission || hasSecretUsage)) {
    findings.push(
      createFinding({
        input,
        ruleKey: "risky-pull-request-target",
        semanticLocation: "on.pull_request_target",
        lineStart: findLine(lines, "pull_request_target"),
        snippet: "pull_request_target",
      })
    )
  }

  if (detectCloudCredentialPattern(input.content)) {
    findings.push(
      createFinding({
        input,
        ruleKey: "long-lived-cloud-credentials",
        semanticLocation: "credentials.cloud-static",
        lineStart: findFirstMatchingLine(lines, /AWS_ACCESS_KEY_ID|GOOGLE_APPLICATION_CREDENTIALS|AZURE_CREDENTIALS/u),
        snippet: null,
      })
    )
  }

  if (detectUnsafeShellInterpolation(input.content)) {
    findings.push(
      createFinding({
        input,
        ruleKey: "unsafe-shell-interpolation",
        semanticLocation: "run.untrusted-context",
        lineStart: findFirstMatchingLine(lines, /run:.*\$\{\{\s*(github\.event\.pull_request|github\.head_ref|github\.ref_name|inputs\.)/u),
        snippet: null,
      })
    )
  }

  if (actionUses.some((actionUse) => isPrivilegedThirdPartyUse(actionUse, input.content))) {
    findings.push(
      createFinding({
        input,
        ruleKey: "untrusted-actions-in-privileged-jobs",
        semanticLocation: "jobs.privileged.third-party-actions",
        lineStart: actionUses.find((actionUse) =>
          isPrivilegedThirdPartyUse(actionUse, input.content)
        )?.line ?? null,
        snippet: null,
      })
    )
  }

  if (hasPullRequestTarget && hasSecretUsage) {
    findings.push(
      createFinding({
        input,
        ruleKey: "privileged-secret-exposure",
        semanticLocation: "pull_request_target.secrets",
        lineStart: findFirstMatchingLine(lines, /secrets\.[A-Z0-9_]+/u),
        snippet: null,
      })
    )
  }

  return dedupeFindings(findings)
}

export function generateFindingFingerprint(input: FingerprintInput): string {
  return createHash("sha256")
    .update(
      [
        input.repositoryId,
        input.workflowPath,
        input.ruleKey,
        input.semanticLocation,
      ].join("\0")
    )
    .digest("hex")
}

export function applySupportedFixes(
  input: ApplySupportedFixesInput
): ApplySupportedFixesResult {
  let content = input.content
  const appliedFindingFingerprints: string[] = []
  const applied: ApplySupportedFixesResult["applied"] = []
  const skipped: ApplySupportedFixesResult["skipped"] = []
  const assumptions: string[] = []
  const changedFiles = new Set<string>()

  const missingPermissionsFinding = input.findings.find(
    (finding) => finding.ruleKey === "missing-explicit-permissions"
  )
  if (missingPermissionsFinding && !/^permissions\s*:/mu.test(content)) {
    content = insertReadOnlyPermissions(content)
    appliedFindingFingerprints.push(missingPermissionsFinding.fingerprint)
    applied.push(
      buildAppliedRemediation({
        finding: missingPermissionsFinding,
        assumption:
          "Added workflow-level read-only token permissions because no explicit permissions block existed.",
      })
    )
    assumptions.push(
      "Missing workflow permissions were set to contents: read to avoid broad default token scope."
    )
    changedFiles.add(missingPermissionsFinding.filePath)
  }

  for (const overbroadFinding of input.findings.filter(
    (finding) => finding.ruleKey === "overbroad-permissions"
  )) {
    const nextContent = replaceWriteAllPermissions(content)

    if (nextContent === content) {
      skipped.push({
        fingerprint: overbroadFinding.fingerprint,
        ruleKey: overbroadFinding.ruleKey,
        filePath: overbroadFinding.filePath,
        reason: "ambiguous_permissions",
      })
      continue
    }

    content = nextContent
    appliedFindingFingerprints.push(overbroadFinding.fingerprint)
    applied.push(
      buildAppliedRemediation({
        finding: overbroadFinding,
        assumption:
          "Replaced write-all token permissions with contents: read for a least-privilege baseline.",
      })
    )
    assumptions.push(
      "write-all token permissions were reduced to contents: read; workflows that publish or deploy may need explicit additional scopes."
    )
    changedFiles.add(overbroadFinding.filePath)
  }

  const actionFindings = input.findings.filter(
    (finding) => finding.ruleKey === "unpinned-third-party-action"
  )
  const resolvedActionRefs = new Set(Object.keys(input.resolvedActionShas))

  for (const actionFinding of actionFindings) {
    const actionRef = actionFinding.semanticLocation.replace(/^uses:/u, "")
    if (!resolvedActionRefs.has(actionRef)) {
      skipped.push({
        fingerprint: actionFinding.fingerprint,
        ruleKey: actionFinding.ruleKey,
        filePath: actionFinding.filePath,
        reason: "unresolved_action_ref",
      })
    }
  }

  for (const [actionRef, sha] of Object.entries(input.resolvedActionShas)) {
    if (!isFullSha(sha)) {
      continue
    }
    const escapedActionRef = actionRef.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")
    const nextContent = content.replace(
      new RegExp(`uses:\\s*${escapedActionRef}`, "gu"),
      `uses: ${actionRef.replace(/@.+$/u, `@${sha}`)}`
    )
    if (nextContent !== content) {
      content = nextContent
      for (const finding of input.findings.filter(
        (candidate) =>
          candidate.ruleKey === "unpinned-third-party-action" &&
          candidate.semanticLocation === `uses:${actionRef}`
      )) {
        appliedFindingFingerprints.push(finding.fingerprint)
        applied.push(
          buildAppliedRemediation({
            finding,
            assumption: `Pinned ${actionRef} after GitHub resolved it to ${sha}.`,
          })
        )
        assumptions.push(
          "Mutable third-party action refs were pinned only when GitHub resolved the current ref to a full commit SHA."
        )
        changedFiles.add(finding.filePath)
      }
    }
  }

  const unsupportedFindings = input.findings.filter(
    (finding) =>
      finding.fixMode !== "deterministic" ||
      (finding.fixMode === "deterministic" && !finding.autofixSupported)
  )

  for (const finding of unsupportedFindings) {
    skipped.push({
      fingerprint: finding.fingerprint,
      ruleKey: finding.ruleKey,
      filePath: finding.filePath,
      reason: "unsupported_fix_mode",
    })
  }

  return {
    changed: content !== input.content,
    content,
    appliedFindingFingerprints,
    applied,
    skipped: dedupeSkippedRemediations(skipped, appliedFindingFingerprints),
    assumptions: [...new Set(assumptions)],
    confidence: applied.length > 0 ? getLowestConfidence(applied) : null,
    filesChanged: [...changedFiles],
  }
}

export function buildAssistedRemediation({
  finding,
  repositoryFullName,
}: {
  finding: WorkflowFinding
  repositoryFullName: string
}): AssistedRemediation {
  if (finding.ruleKey === "risky-pull-request-target") {
    return {
      fixMode: "assisted",
      confidence: "medium",
      riskSummary:
        "This workflow runs in a privileged pull_request_target context while checking out or executing pull request controlled code.",
      targetArchitecture:
        "split untrusted pull request code execution into a pull_request workflow and keep privileged labeling, commenting, or approval actions in a separate pull_request_target workflow.",
      steps: [
        `Review ${finding.filePath} in ${repositoryFullName} and identify steps that execute pull request code.`,
        "Move checkout and test/build commands that use pull request head refs into a pull_request workflow.",
        "Keep only trusted metadata operations in pull_request_target and remove write tokens or secrets from untrusted jobs.",
      ],
      validationSteps: [
        "Open a pull request from a fork and confirm untrusted code runs without repository write tokens or secrets.",
        "Confirm the privileged workflow no longer checks out the pull request head commit.",
      ],
      pullRequestTemplate:
        "Split privileged pull_request_target behavior from untrusted pull request code execution.",
    }
  }

  if (finding.ruleKey === "long-lived-cloud-credentials") {
    return {
      fixMode: "assisted",
      confidence: "medium",
      riskSummary:
        "This workflow appears to use long-lived cloud credentials where short-lived OIDC credentials are safer.",
      targetArchitecture:
        "For AWS, replace static access keys with GitHub OIDC and an IAM role scoped to this repository and workflow.",
      steps: [
        "Create an AWS IAM OIDC provider for GitHub Actions if one does not already exist.",
        `Create an IAM role scoped to ${repositoryFullName} and the intended branch or environment.`,
        "Replace static AWS access key secrets with aws-actions/configure-aws-credentials using role-to-assume.",
      ],
      validationSteps: [
        "Run the workflow on the intended branch and confirm AWS calls succeed with the assumed role.",
        "Remove unused static cloud credential secrets after the OIDC workflow succeeds.",
      ],
      pullRequestTemplate:
        "Migrate AWS authentication from long-lived secrets to GitHub OIDC.",
    }
  }

  if (finding.ruleKey === "unsafe-shell-interpolation") {
    return {
      fixMode: "assisted",
      confidence: "medium",
      riskSummary:
        "This workflow interpolates user-controlled GitHub context directly into shell commands.",
      targetArchitecture:
        "Pass untrusted values through environment variables and quote them inside shell commands.",
      steps: [
        `Review the run step in ${finding.filePath} and identify user-controlled expressions.`,
        "Move expressions such as pull request title, body, ref names, or inputs into env values.",
        "Quote shell variable usage and avoid eval-like command construction.",
      ],
      validationSteps: [
        "Run the workflow with branch names or input values containing shell metacharacters.",
        "Confirm the value is treated as data and not executed as a command.",
      ],
      pullRequestTemplate:
        "Move user-controlled GitHub context out of direct shell interpolation.",
    }
  }

  if (finding.ruleKey === "privileged-secret-exposure") {
    return {
      fixMode: "assisted",
      confidence: "medium",
      riskSummary:
        "This workflow may expose secrets to code or events influenced by external contributors.",
      targetArchitecture:
        "Separate untrusted pull request work from jobs that require secrets, or protect secret access behind approved environments.",
      steps: [
        `Review secret usage in ${finding.filePath}.`,
        "Move secret-dependent steps to trusted events such as push to protected branches or protected environments.",
        "Ensure forked pull requests cannot cause secret-bearing commands to run.",
      ],
      validationSteps: [
        "Open a forked pull request and confirm secret-dependent jobs do not run automatically.",
        "Confirm secret-dependent deployment paths require trusted branch or environment approval.",
      ],
      pullRequestTemplate:
        "Separate secret-bearing workflow steps from untrusted pull request execution.",
    }
  }

  return {
    fixMode: "assisted",
    confidence: "low",
    riskSummary: finding.summary,
    targetArchitecture: finding.recommendedFix,
    steps: [finding.recommendedFix],
    validationSteps: ["Re-run ActionPin and the affected workflow after changes."],
    pullRequestTemplate: null,
  }
}

export function createFixPullRequestBody({
  findings,
  filesChanged,
  confidence,
  skipped,
  assumptions,
}: {
  findings: WorkflowFinding[]
  filesChanged: string[]
  confidence?: FixConfidence | null
  skipped?: ApplySupportedFixesResult["skipped"]
  assumptions: string[]
}): string {
  const addressed = findings
    .map((finding) => `- ${finding.title} in \`${finding.filePath}\``)
    .join("\n")
  const files = filesChanged.map((file) => `- \`${file}\``).join("\n")
  const assumptionLines = assumptions.length > 0
    ? assumptions.map((assumption) => `- ${assumption}`).join("\n")
    : "- No semantic deployment assumptions were made."
  const skippedLines = skipped && skipped.length > 0
    ? skipped
        .map(
          (skippedFinding) =>
            `- ${skippedFinding.ruleKey} in \`${skippedFinding.filePath}\` (${skippedFinding.reason})`
        )
        .join("\n")
    : "- No requested supported findings were skipped."

  return [
    "## Summary",
    "ActionPin generated a deterministic hardening patch for supported GitHub Actions findings.",
    confidence ? `Confidence: ${confidence}` : "Confidence: high",
    "",
    "## Findings Addressed",
    addressed,
    "",
    "## Findings Skipped",
    skippedLines,
    "",
    "## Why This Matters",
    "These changes reduce mutable supply-chain and token-permission risk while keeping the workflow behavior reviewable.",
    "",
    "## Files Changed",
    files,
    "",
    "## Assumptions",
    assumptionLines,
    "",
    "## Follow-Up",
    "- Review and merge this PR after CI passes. ActionPin never auto-merges remediation PRs.",
  ].join("\n")
}

function createFinding({
  input,
  ruleKey,
  semanticLocation,
  lineStart,
  snippet,
}: {
  input: ScanWorkflowInput
  ruleKey: RuleKey
  semanticLocation: string
  lineStart: number | null
  snippet: string | null
}): WorkflowFinding {
  const definition = ruleDefinitions[ruleKey]

  return {
    ruleKey,
    title: definition.title,
    severity: definition.severity,
    status: "open",
    fingerprint: generateFindingFingerprint({
      repositoryId: input.repositoryId,
      workflowPath: input.path,
      ruleKey,
      semanticLocation,
    }),
    summary: definition.description,
    detailsMarkdown: `${definition.whyItMatters}\n\nRecommended fix: ${definition.recommendedFix}`,
    filePath: input.path,
    lineStart,
    lineEnd: lineStart,
    offendingSnippet: snippet,
    autofixSupported: definition.autofixSupported,
    fixMode: definition.fixMode,
    recommendedFix: definition.recommendedFix,
    semanticLocation,
  }
}

function buildAppliedRemediation({
  finding,
  assumption,
}: {
  finding: WorkflowFinding
  assumption: string
}): ApplySupportedFixesResult["applied"][number] {
  return {
    fingerprint: finding.fingerprint,
    ruleKey: finding.ruleKey,
    filePath: finding.filePath,
    fixMode: "deterministic",
    confidence: "high",
    assumption,
  }
}

function replaceWriteAllPermissions(content: string): string {
  return content
    .replace(
      /^permissions\s*:\s*write-all\s*$/gmu,
      "permissions:\n  contents: read"
    )
    .replace(
      /^(\s+)permissions\s*:\s*write-all\s*$/gmu,
      "$1permissions:\n$1  contents: read"
    )
}

function dedupeSkippedRemediations(
  skipped: ApplySupportedFixesResult["skipped"],
  appliedFindingFingerprints: string[]
): ApplySupportedFixesResult["skipped"] {
  const appliedFingerprintSet = new Set(appliedFindingFingerprints)
  const uniqueSkipped = new Map<string, ApplySupportedFixesResult["skipped"][number]>()

  for (const skippedRemediation of skipped) {
    if (!appliedFingerprintSet.has(skippedRemediation.fingerprint)) {
      uniqueSkipped.set(skippedRemediation.fingerprint, skippedRemediation)
    }
  }

  return [...uniqueSkipped.values()]
}

function getLowestConfidence(
  applied: ApplySupportedFixesResult["applied"]
): FixConfidence {
  const confidenceRank: Record<FixConfidence, number> = {
    high: 3,
    medium: 2,
    low: 1,
  }

  return applied.reduce<FixConfidence>(
    (lowestConfidence, remediation) =>
      confidenceRank[remediation.confidence] < confidenceRank[lowestConfidence]
        ? remediation.confidence
        : lowestConfidence,
    "high"
  )
}

function findActionUses(lines: string[]): ActionUse[] {
  let currentJob: string | null = null

  return lines.flatMap((line, index) => {
    const jobMatch = line.match(/^\s{2}([A-Za-z0-9_-]+):\s*$/u)
    if (jobMatch?.[1] && !["steps", "permissions", "with", "env"].includes(jobMatch[1])) {
      currentJob = jobMatch[1]
    }

    const usesMatch = line.match(/uses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)@([^\s#]+)/u)
    if (!usesMatch?.[1] || !usesMatch[2]) {
      return []
    }

    const [owner, repo] = usesMatch[1].split("/")
    if (!owner || !repo) {
      return []
    }

    return [{
      value: `${usesMatch[1]}@${usesMatch[2]}`,
      owner,
      repo,
      ref: usesMatch[2],
      line: index + 1,
      jobName: currentJob,
      snippet: line.trim(),
    }]
  })
}

function isFullSha(ref: string): boolean {
  return /^[a-f0-9]{40}$/iu.test(ref)
}

function isGithubMaintainedAction(owner: string): boolean {
  return ["actions", "github"].includes(owner.toLowerCase())
}

function checksOutPullRequestHead(content: string): boolean {
  return /actions\/checkout@[\w.-]+[\s\S]{0,200}(github\.event\.pull_request\.head|github\.head_ref)/u.test(content)
}

function detectCloudCredentialPattern(content: string): boolean {
  return /AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|GOOGLE_APPLICATION_CREDENTIALS|GCP_SA_KEY|AZURE_CREDENTIALS|azure\/login[\s\S]{0,120}creds:/u.test(content)
}

function detectUnsafeShellInterpolation(content: string): boolean {
  return /run:.*\$\{\{\s*(github\.event\.pull_request\.(title|body|head\.ref)|github\.head_ref|github\.ref_name|inputs\.)/u.test(content)
}

function isPrivilegedThirdPartyUse(actionUse: ActionUse, content: string): boolean {
  if (isGithubMaintainedAction(actionUse.owner)) {
    return false
  }

  return (
    /permissions\s*:\s*write-all/u.test(content) ||
    /^\s*[a-z-]+\s*:\s*write\s*$/mu.test(content) ||
    /\b(secrets\.|deploy|deployment|release|publish|npm publish|docker push)\b/iu.test(content) ||
    /deploy|release|publish/iu.test(actionUse.jobName ?? "")
  )
}

function findLine(lines: string[], needle: string): number | null {
  const lineIndex = lines.findIndex((line) => line.includes(needle))
  return lineIndex >= 0 ? lineIndex + 1 : null
}

function findFirstMatchingLine(lines: string[], pattern: RegExp): number | null {
  const lineIndex = lines.findIndex((line) => pattern.test(line))
  return lineIndex >= 0 ? lineIndex + 1 : null
}

function dedupeFindings(findings: WorkflowFinding[]): WorkflowFinding[] {
  return [...new Map(findings.map((finding) => [finding.fingerprint, finding])).values()]
}

function insertReadOnlyPermissions(content: string): string {
  const lines = content.split("\n")
  const jobsIndex = lines.findIndex((line) => /^jobs\s*:/u.test(line))
  const insertIndex = jobsIndex >= 0 ? jobsIndex : Math.min(2, lines.length)
  const nextLines = [
    ...lines.slice(0, insertIndex),
    "permissions:",
    "  contents: read",
    ...lines.slice(insertIndex),
  ]

  return nextLines.join("\n")
}
