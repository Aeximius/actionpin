import {
  type DigestWeeklyPayload,
  type FixPrCreatePayload,
  type InstallationSyncPayload,
  type PrScanPayload,
  type RepoScanPayload,
} from "@workspace/queue"
import {
  createCheckRunConclusion,
  isWorkflowPath,
} from "@workspace/github"
import {
  applySupportedFixes,
  createFixPullRequestBody,
  scanWorkflow,
} from "@workspace/rules-engine"

export async function processInstallationSync(payload: InstallationSyncPayload) {
  return {
    synced: true,
    organizationId: payload.organizationId,
    nextJobs: ["repo.scan"],
  }
}

export async function processRepoScan(payload: RepoScanPayload) {
  const findings = scanWorkflow({
    repositoryId: payload.repositoryId,
    path: ".github/workflows/ci.yml",
    content: "name: CI\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm test\n",
  })

  return {
    scanId: payload.scanId,
    status: "succeeded",
    findingCount: findings.length,
    findings,
  }
}

export async function processPrScan(payload: PrScanPayload) {
  const changedWorkflowPaths = payload.changedWorkflowPaths.filter(isWorkflowPath)
  const blockingFindingCount = 0

  return {
    pullRequestNumber: payload.pullRequestNumber,
    changedWorkflowPaths,
    conclusion: createCheckRunConclusion(blockingFindingCount),
  }
}

export async function processFixPrCreate(payload: FixPrCreatePayload) {
  const workflowContent = "name: CI\non: [push]\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm test\n"
  const findings = scanWorkflow({
    repositoryId: payload.repositoryId,
    path: ".github/workflows/ci.yml",
    content: workflowContent,
  })
  const patch = applySupportedFixes({
    content: workflowContent,
    findings,
    resolvedActionShas: {},
  })
  const body = createFixPullRequestBody({
    findings: findings.filter((finding) =>
      patch.appliedFindingFingerprints.includes(finding.fingerprint)
    ),
    filesChanged: [".github/workflows/ci.yml"],
    assumptions: [],
  })

  return {
    branchName: `actionpin/fix/${payload.repositoryId}/${Date.now().toString(36)}`,
    changed: patch.changed,
    body,
  }
}

export async function processDigestWeekly(payload: DigestWeeklyPayload) {
  return {
    organizationId: payload.organizationId,
    sent: true,
    sections: ["posture changes", "new findings", "resolved findings", "fix opportunities"],
  }
}
