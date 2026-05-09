import {
  type DigestWeeklyPayload,
  type AiGeneratePayload,
  type FixPrCreatePayload,
  type InstallationSyncPayload,
  type PrScanPayload,
  type RemediationRunPayload,
  type RepoScanPayload,
} from "@workspace/queue"
import {
  buildAiSourceKey,
  evaluateAiAvailability,
  generateAiArtifact,
  hashAiInput,
  type AiGenerationConfig,
  type FindingSummaryInput,
  type GenerateAiArtifactInput,
} from "@workspace/ai"
import {
  activityLogs,
  aiArtifacts,
  and,
  createDb,
  desc,
  eq,
  fixPullRequestFindings,
  fixPullRequests,
  findings as dbFindings,
  inArray,
  installations,
  not,
  organizationMemberships,
  organizations,
  orgPolicies,
  remediationRunFindings,
  remediationRuns,
  repoPolicyOverrides,
  repositories,
  scans,
  sql,
  users,
  workflows,
} from "@workspace/db"
import {
  createCheckRunConclusion,
  createInstallationOctokit,
  type GitHubAppConfig,
  isWorkflowPath,
} from "@workspace/github"
import {
  applySupportedFixes,
  createFixPullRequestBody,
  scanWorkflow,
} from "@workspace/rules-engine"
import {
  type BillingPlan,
  type BillingStatus,
  type FixMode,
  defaultOrgPolicy,
  hasPaidPlanAccess,
  isFeatureEnabledForPlan,
  orgPolicySchema,
  repoPolicyOverrideSchema,
  resolveRulePolicy,
  selectPlanEligibleRepositories,
  type WorkflowFinding,
} from "@workspace/types"

import { nextSeenFindingStatus } from "./finding-lifecycle.js"
import type { DigestEmail, EmailSender } from "./email.js"

type AppDb = ReturnType<typeof createDb>["db"]

interface ProcessorDependencies {
  db?: AppDb
  aiConfig?: AiGenerationConfig
  emailSender?: EmailSender
  githubAppConfig?: GitHubAppConfig
}

export async function processInstallationSync(
  payload: InstallationSyncPayload,
  dependencies: ProcessorDependencies = {}
) {
  const { db, githubAppConfig } = requireDbAndGitHubConfig(dependencies)
  const installationContext = await loadInstallationContext({
    db,
    installationId: payload.installationId,
    githubInstallationId: payload.githubInstallationId,
  })

  if (!installationContext) {
    console.warn(
      "Skipping installation sync because installation is not in DB",
      {
        githubInstallationId: payload.githubInstallationId,
        trigger: payload.trigger,
      }
    )
    return {
      synced: false,
      organizationId: payload.organizationId,
      repositoryCount: 0,
      scanJobs: [],
    }
  }

  console.info("Starting GitHub installation sync", {
    organizationId: installationContext.organizationId,
    installationId: installationContext.installationId,
    githubInstallationId: installationContext.githubInstallationId,
    trigger: payload.trigger,
  })

  const installationOctokit = createInstallationOctokit({
    appConfig: githubAppConfig,
    installationId: installationContext.githubInstallationId,
  })
  const syncedRepositories = await syncInstallationRepositories({
    db,
    installationOctokit,
    installationContext,
  })
  const scanJobs = await createQueuedScans({
    db,
    repositories: syncedRepositories,
    triggerType: payload.trigger === "scheduled" ? "scheduled" : "installation",
  })

  await db.insert(activityLogs).values({
    organizationId: installationContext.organizationId,
    actorType: "system",
    actorId: "github",
    eventType: "installation.synced",
    metadataJson: {
      message: "GitHub installation repository and workflow metadata synced.",
      repositoryCount: syncedRepositories.length,
      scanCount: scanJobs.length,
      githubInstallationId: installationContext.githubInstallationId,
      trigger: payload.trigger,
    },
  })

  console.info("Completed GitHub installation sync", {
    organizationId: installationContext.organizationId,
    repositoryCount: syncedRepositories.length,
    scanCount: scanJobs.length,
  })

  return {
    synced: true,
    organizationId: installationContext.organizationId,
    repositoryCount: syncedRepositories.length,
    scanJobs,
  }
}

export async function processRepoScan(
  payload: RepoScanPayload,
  dependencies: ProcessorDependencies = {}
) {
  const { db, githubAppConfig } = requireDbAndGitHubConfig(dependencies)
  const repositoryContext = await loadRepositoryGitHubContext(
    db,
    payload.repositoryId
  )

  if (!repositoryContext) {
    throw new Error(`Repository not found for scan: ${payload.repositoryId}`)
  }

  if (!isRepositoryEligibleForPlan(repositoryContext)) {
    await db
      .update(scans)
      .set({
        status: "skipped",
        completedAt: new Date(),
        errorMessage: "Repository is outside the current plan limits.",
        updatedAt: sql`now()`,
      })
      .where(eq(scans.id, payload.scanId))
    await db.insert(activityLogs).values({
      organizationId: repositoryContext.organizationId,
      repositoryId: payload.repositoryId,
      actorType: "system",
      actorId: "worker",
      eventType: "scan.skipped_plan_limit",
      metadataJson: {
        message: `Repository scan skipped for ${repositoryContext.fullName} because it is outside the current plan limits.`,
        scanId: payload.scanId,
      },
    })

    return {
      scanId: payload.scanId,
      status: "skipped",
      findingCount: 0,
      findings: [],
      aiJobs: [],
    }
  }

  console.info("Starting repository scan", {
    repositoryId: payload.repositoryId,
    scanId: payload.scanId,
    fullName: repositoryContext.fullName,
    triggerType: payload.triggerType,
  })

  await db
    .update(scans)
    .set({
      status: "running",
      startedAt: new Date(),
      errorMessage: null,
      updatedAt: sql`now()`,
    })
    .where(eq(scans.id, payload.scanId))

  const installationOctokit = createInstallationOctokit({
    appConfig: githubAppConfig,
    installationId: repositoryContext.githubInstallationId,
  })

  try {
    const workflowRows = await syncRepositoryWorkflows({
      db,
      installationOctokit,
      repository: repositoryContext,
    })
    const findings = (
      await Promise.all(
        workflowRows.map(async (workflow) => {
          const content = await fetchWorkflowContent({
            installationOctokit,
            repository: repositoryContext,
            path: workflow.path,
            ref: payload.headSha ?? repositoryContext.defaultBranch,
          })

          if (!content) {
            console.warn("Workflow content unavailable during scan", {
              repositoryId: payload.repositoryId,
              path: workflow.path,
            })
            return []
          }

          return scanWorkflow({
            repositoryId: payload.repositoryId,
            path: workflow.path,
            content,
          }).map((finding) => ({
            ...finding,
            workflowId: workflow.id,
          }))
        })
      )
    ).flat()
    const persistedFindings = await persistScanFindings({
      db,
      scanId: payload.scanId,
      repositoryId: payload.repositoryId,
      findings,
    })
    const aiJobs = await buildAiJobsForFindings({
      db,
      repositoryId: payload.repositoryId,
      findings: persistedFindings,
    })

    await db
      .update(workflows)
      .set({ lastScannedAt: new Date(), updatedAt: sql`now()` })
      .where(eq(workflows.repositoryId, payload.repositoryId))
    await db
      .update(scans)
      .set({
        status: "succeeded",
        completedAt: new Date(),
        errorMessage: null,
        updatedAt: sql`now()`,
      })
      .where(eq(scans.id, payload.scanId))
    await db.insert(activityLogs).values({
      organizationId: repositoryContext.organizationId,
      repositoryId: payload.repositoryId,
      actorType: "system",
      actorId: "worker",
      eventType: "scan.succeeded",
      metadataJson: {
        message: `Repository scan completed for ${repositoryContext.fullName}.`,
        scanId: payload.scanId,
        workflowCount: workflowRows.length,
        findingCount: findings.length,
      },
    })

    console.info("Completed repository scan", {
      repositoryId: payload.repositoryId,
      scanId: payload.scanId,
      workflowCount: workflowRows.length,
      findingCount: findings.length,
    })

    return {
      scanId: payload.scanId,
      status: "succeeded",
      findingCount: findings.length,
      findings,
      aiJobs,
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown scan error"

    await db
      .update(scans)
      .set({
        status: "failed",
        completedAt: new Date(),
        errorMessage,
        updatedAt: sql`now()`,
      })
      .where(eq(scans.id, payload.scanId))
    await db.insert(activityLogs).values({
      organizationId: repositoryContext.organizationId,
      repositoryId: payload.repositoryId,
      actorType: "system",
      actorId: "worker",
      eventType: "scan.failed",
      metadataJson: {
        message: `Repository scan failed for ${repositoryContext.fullName}.`,
        scanId: payload.scanId,
        errorMessage,
      },
    })

    console.error("Repository scan failed", {
      repositoryId: payload.repositoryId,
      scanId: payload.scanId,
      errorMessage,
    })
    throw error
  }
}

export async function processPrScan(
  payload: PrScanPayload,
  dependencies: ProcessorDependencies = {}
) {
  const { db, githubAppConfig } = requireDbAndGitHubConfig(dependencies)
  const repositoryContext = await loadRepositoryGitHubContext(
    db,
    payload.repositoryId
  )

  if (!repositoryContext) {
    throw new Error(
      `Repository not found for pull request scan: ${payload.repositoryId}`
    )
  }

  if (
    !isRepositoryEligibleForPlan(repositoryContext) ||
    !isFeatureEnabledForPlan({
      plan: repositoryContext.plan,
      billingStatus: repositoryContext.billingStatus,
      feature: "prGuardrailsEnabled",
    })
  ) {
    if (payload.scanId) {
      await db
        .update(scans)
        .set({
          status: "skipped",
          completedAt: new Date(),
          errorMessage: "Pull request scan is outside the current plan limits.",
          updatedAt: sql`now()`,
        })
        .where(eq(scans.id, payload.scanId))
      await db.insert(activityLogs).values({
        organizationId: repositoryContext.organizationId,
        repositoryId: payload.repositoryId,
        actorType: "system",
        actorId: "worker",
        eventType: "pr_scan.skipped_plan_limit",
        metadataJson: {
          message: `Pull request scan skipped for ${repositoryContext.fullName} because it is outside the current plan limits.`,
          pullRequestNumber: payload.pullRequestNumber,
          scanId: payload.scanId,
        },
      })
    }

    return {
      pullRequestNumber: payload.pullRequestNumber,
      changedWorkflowPaths: [],
      conclusion: "neutral" as const,
      findingCount: 0,
      blockingFindingCount: 0,
      aiReviewMarkdown: null,
    }
  }

  const scanId =
    payload.scanId ??
    (
      await db
        .insert(scans)
        .values({
          repositoryId: payload.repositoryId,
          triggerType: "pull_request",
          status: "queued",
          headSha: payload.headSha,
        })
        .returning({ id: scans.id })
    )[0]?.id

  if (!scanId) {
    throw new Error("Could not create pull request scan")
  }

  await db
    .update(scans)
    .set({
      status: "running",
      startedAt: new Date(),
      errorMessage: null,
      updatedAt: sql`now()`,
    })
    .where(eq(scans.id, scanId))

  const installationOctokit = createInstallationOctokit({
    appConfig: githubAppConfig,
    installationId: repositoryContext.githubInstallationId,
  })
  const changedWorkflowPaths =
    payload.changedWorkflowPaths.length > 0
      ? payload.changedWorkflowPaths.filter(isWorkflowPath)
      : await fetchPullRequestWorkflowPaths({
          installationOctokit,
          repository: repositoryContext,
          pullRequestNumber: payload.pullRequestNumber,
        })
  const findings = (
    await Promise.all(
      changedWorkflowPaths.map(async (path) => {
        const content = await fetchWorkflowContent({
          installationOctokit,
          repository: repositoryContext,
          path,
          ref: payload.headSha,
        })

        if (!content) {
          return []
        }

        return scanWorkflow({
          repositoryId: payload.repositoryId,
          path,
          content,
        })
      })
    )
  ).flat()
  const policyContext = await loadPolicyContext(db, payload.repositoryId)
  const policyFindings = findings.filter(
    (finding) =>
      resolveRulePolicy({
        orgPolicy: policyContext.orgPolicy,
        repoOverride: policyContext.repoOverride,
        ruleKey: finding.ruleKey,
      }).enabled
  )
  const blockingFindings = policyFindings.filter(
    (finding) =>
      resolveRulePolicy({
        orgPolicy: policyContext.orgPolicy,
        repoOverride: policyContext.repoOverride,
        ruleKey: finding.ruleKey,
      }).mode === "blocking"
  )
  const conclusion = createCheckRunConclusion(blockingFindings.length)
  await createPullRequestCheckRun({
    installationOctokit,
    repository: repositoryContext,
    headSha: payload.headSha,
    conclusion,
    findings: policyFindings,
    blockingFindingCount: blockingFindings.length,
  })
  await db
    .update(scans)
    .set({
      status: "succeeded",
      completedAt: new Date(),
      errorMessage: null,
      updatedAt: sql`now()`,
    })
    .where(eq(scans.id, scanId))
  await db.insert(activityLogs).values({
    organizationId: repositoryContext.organizationId,
    repositoryId: payload.repositoryId,
    actorType: "system",
    actorId: "worker",
    eventType: "pr_scan.succeeded",
    metadataJson: {
      message: `Pull request scan completed for ${repositoryContext.fullName}.`,
      pullRequestNumber: payload.pullRequestNumber,
      changedWorkflowCount: changedWorkflowPaths.length,
      findingCount: policyFindings.length,
      blockingFindingCount: blockingFindings.length,
      conclusion,
    },
  })
  const aiRepositoryContext = await loadRepositoryContext(
    db,
    payload.repositoryId
  )
  const aiReview =
    aiRepositoryContext && isAiAllowed(aiRepositoryContext)
      ? await generateAndPersistArtifact({
          db,
          organizationId: aiRepositoryContext.organizationId,
          repositoryId: aiRepositoryContext.repositoryId,
          findingId: null,
          sourceKey: buildAiSourceKey({
            artifactType: "pr_review_summary",
            repositoryId: aiRepositoryContext.repositoryId,
            pullRequestNumber: payload.pullRequestNumber,
            headSha: payload.headSha,
          }),
          request: {
            artifactType: "pr_review_summary",
            repositoryFullName: aiRepositoryContext.repositoryFullName,
            pullRequestNumber: payload.pullRequestNumber,
            changedWorkflowPaths,
            findingSummaries: policyFindings.map((finding) => ({
              title: finding.title,
              ruleKey: finding.ruleKey,
              severity: finding.severity,
              repository: aiRepositoryContext.repositoryFullName,
              filePath: finding.filePath,
              summary: finding.summary,
              autofixSupported: finding.autofixSupported,
            })),
            conclusion,
          },
          aiConfig: dependencies.aiConfig,
        })
      : null

  return {
    pullRequestNumber: payload.pullRequestNumber,
    changedWorkflowPaths,
    conclusion,
    findingCount: policyFindings.length,
    blockingFindingCount: blockingFindings.length,
    aiReviewMarkdown: aiReview?.contentMarkdown ?? null,
  }
}

export async function processFixPrCreate(
  payload: FixPrCreatePayload,
  dependencies: ProcessorDependencies = {}
) {
  const { db, githubAppConfig } = requireDbAndGitHubConfig(dependencies)
  const repositoryContext = await loadRepositoryGitHubContext(
    db,
    payload.repositoryId
  )

  if (!repositoryContext) {
    throw new Error(`Repository not found for fix PR: ${payload.repositoryId}`)
  }

  if (
    !isRepositoryEligibleForPlan(repositoryContext) ||
    !isFeatureEnabledForPlan({
      plan: repositoryContext.plan,
      billingStatus: repositoryContext.billingStatus,
      feature: "fixPrEnabled",
    })
  ) {
    await db.insert(activityLogs).values({
      organizationId: repositoryContext.organizationId,
      repositoryId: payload.repositoryId,
      actorType: "system",
      actorId: "worker",
      eventType: "fix_pr.skipped_plan_limit",
      metadataJson: {
        message: `Remediation PR skipped for ${repositoryContext.fullName} because it is outside the current plan limits.`,
        findingCount: payload.findingIds.length,
      },
    })

    return {
      created: false,
      reason: "plan_limit",
    }
  }

  const requestedFindings = await loadFixableFindings({
    db,
    repositoryId: payload.repositoryId,
    findingIds: payload.findingIds,
  })

  if (requestedFindings.length === 0) {
    throw new Error("No open fixable findings found for remediation PR")
  }

  const installationOctokit = createInstallationOctokit({
    appConfig: githubAppConfig,
    installationId: repositoryContext.githubInstallationId,
  })
  const branchName = `actionpin/fix/${payload.repositoryId}/${Date.now().toString(36)}`
  const filesChanged: string[] = []
  const appliedFindings: WorkflowFinding[] = []
  const skippedRemediations: ReturnType<typeof applySupportedFixes>["skipped"] =
    []
  const remediationAssumptions = new Set<string>()
  let lowestConfidence: ReturnType<typeof applySupportedFixes>["confidence"] =
    null

  console.info("Starting fix PR creation", {
    repositoryId: payload.repositoryId,
    branchName,
    findingCount: requestedFindings.length,
  })

  const { data: baseRef } = await installationOctokit.rest.git.getRef({
    owner: repositoryContext.ownerLogin,
    repo: repositoryContext.name,
    ref: `heads/${repositoryContext.defaultBranch}`,
  })

  await installationOctokit.rest.git.createRef({
    owner: repositoryContext.ownerLogin,
    repo: repositoryContext.name,
    ref: `refs/heads/${branchName}`,
    sha: baseRef.object.sha,
  })

  for (const [path, findingsForPath] of groupFindingsByPath(
    requestedFindings
  )) {
    const currentFile = await fetchWorkflowFile({
      installationOctokit,
      repository: repositoryContext,
      path,
      ref: repositoryContext.defaultBranch,
    })

    if (!currentFile) {
      console.warn("Skipping fix for missing workflow file", {
        repositoryId: payload.repositoryId,
        path,
      })
      continue
    }

    const currentFindings = scanWorkflow({
      repositoryId: payload.repositoryId,
      path,
      content: currentFile.content,
    }).filter((finding) =>
      findingsForPath.some(
        (requestedFinding) =>
          requestedFinding.fingerprint === finding.fingerprint
      )
    )

    if (currentFindings.length === 0) {
      continue
    }

    const resolvedActionShas = await resolveActionShas({
      installationOctokit,
      findings: currentFindings,
    })
    const patch = applySupportedFixes({
      content: currentFile.content,
      findings: currentFindings,
      resolvedActionShas,
    })

    if (!patch.changed) {
      skippedRemediations.push(...patch.skipped)
      continue
    }

    await installationOctokit.rest.repos.createOrUpdateFileContents({
      owner: repositoryContext.ownerLogin,
      repo: repositoryContext.name,
      path,
      message: `Harden GitHub Actions workflow ${path}`,
      content: Buffer.from(patch.content, "utf8").toString("base64"),
      sha: currentFile.sha,
      branch: branchName,
    })

    filesChanged.push(path)
    skippedRemediations.push(...patch.skipped)
    for (const assumption of patch.assumptions) {
      remediationAssumptions.add(assumption)
    }
    lowestConfidence = mergeConfidence(lowestConfidence, patch.confidence)
    appliedFindings.push(
      ...currentFindings.filter((finding) =>
        patch.appliedFindingFingerprints.includes(finding.fingerprint)
      )
    )
  }

  if (filesChanged.length === 0 || appliedFindings.length === 0) {
    throw new Error("No supported remediation changes could be applied")
  }

  const body = createFixPullRequestBody({
    findings: appliedFindings,
    filesChanged,
    confidence: lowestConfidence,
    skipped: skippedRemediations,
    assumptions: [...remediationAssumptions],
  })
  const { data: pullRequest } = await installationOctokit.rest.pulls.create({
    owner: repositoryContext.ownerLogin,
    repo: repositoryContext.name,
    title: "Harden GitHub Actions workflows",
    head: branchName,
    base: repositoryContext.defaultBranch,
    body,
  })
  const [fixPullRequest] = await db
    .insert(fixPullRequests)
    .values({
      repositoryId: payload.repositoryId,
      githubPrNumber: pullRequest.number,
      githubPrUrl: pullRequest.html_url,
      branchName,
      status: "open",
      createdByUserId: isUuid(payload.requestedByUserId)
        ? payload.requestedByUserId
        : null,
    })
    .returning({ id: fixPullRequests.id })

  if (fixPullRequest) {
    const findingRows = await db
      .select({ id: dbFindings.id })
      .from(dbFindings)
      .where(
        and(
          eq(dbFindings.repositoryId, payload.repositoryId),
          inArray(
            dbFindings.fingerprint,
            appliedFindings.map((finding) => finding.fingerprint)
          )
        )
      )

    if (findingRows.length > 0) {
      await db.insert(fixPullRequestFindings).values(
        findingRows.map((finding) => ({
          fixPullRequestId: fixPullRequest.id,
          findingId: finding.id,
        }))
      )
    }
  }

  await db.insert(activityLogs).values({
    organizationId: repositoryContext.organizationId,
    repositoryId: payload.repositoryId,
    actorType: "user",
    actorId: payload.requestedByUserId,
    eventType: "fix_pr.created",
    metadataJson: {
      message: `Fix PR #${pullRequest.number} created for ${repositoryContext.fullName}.`,
      pullRequestUrl: pullRequest.html_url,
      findingCount: appliedFindings.length,
      filesChanged,
    },
  })

  console.info("Created fix PR", {
    repositoryId: payload.repositoryId,
    pullRequestNumber: pullRequest.number,
    filesChanged,
  })

  return {
    branchName,
    changed: true,
    pullRequestNumber: pullRequest.number,
    pullRequestUrl: pullRequest.html_url,
    body,
  }
}

export async function processRemediationRun(
  payload: RemediationRunPayload,
  dependencies: ProcessorDependencies = {}
) {
  const { db } = requireDb(dependencies)
  await db
    .update(remediationRuns)
    .set({
      status: "running",
      startedAt: new Date(),
      updatedAt: sql`now()`,
    })
    .where(eq(remediationRuns.id, payload.remediationRunId))

  const fixableFindings = await loadRemediationRunFindings({
    db,
    payload,
  })

  if (fixableFindings.length === 0) {
    await completeRemediationRun({
      db,
      payload,
      status: "skipped",
      summary: {
        message: "No deterministic findings were available for remediation.",
        repositoryCount: 0,
        findingCount: 0,
        pullRequestCount: 0,
      },
    })

    return {
      status: "skipped" as const,
      repositoryCount: 0,
      findingCount: 0,
      pullRequestCount: 0,
    }
  }

  await db
    .insert(remediationRunFindings)
    .values(
      fixableFindings.map((finding) => ({
        remediationRunId: payload.remediationRunId,
        findingId: finding.id,
        result: "queued",
        metadataJson: {
          repositoryId: finding.repositoryId,
          ruleKey: finding.ruleKey,
        },
      }))
    )
    .onConflictDoNothing()

  const findingsByRepository = groupRowsBy(
    fixableFindings,
    (finding) => finding.repositoryId
  )
  const results = []

  for (const [repositoryId, repositoryFindings] of findingsByRepository) {
    const firstFinding = repositoryFindings[0]

    if (!firstFinding) {
      continue
    }

    try {
      const result = await processFixPrCreate(
        {
          repositoryId,
          installationId: firstFinding.installationId,
          findingIds: repositoryFindings.map((finding) => finding.id),
          requestedByUserId: payload.requestedByUserId,
          remediationRunId: payload.remediationRunId,
        },
        dependencies
      )
      results.push(result)
      await markRemediationRunFindings({
        db,
        remediationRunId: payload.remediationRunId,
        findingIds: repositoryFindings.map((finding) => finding.id),
        result: result.created === false ? "skipped" : "applied",
        metadataJson: result,
      })
    } catch (error) {
      results.push({
        created: false,
        reason: error instanceof Error ? error.message : "unknown_error",
      })
      await markRemediationRunFindings({
        db,
        remediationRunId: payload.remediationRunId,
        findingIds: repositoryFindings.map((finding) => finding.id),
        result: "failed",
        metadataJson: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      })
    }
  }

  const summary = summarizeRemediationRunResults({
    repositoryCount: findingsByRepository.size,
    findingCount: fixableFindings.length,
    results,
  })

  await completeRemediationRun({
    db,
    payload,
    status: summary.status,
    summary,
  })

  return summary
}

export async function processDigestWeekly(
  payload: DigestWeeklyPayload,
  dependencies: ProcessorDependencies = {}
) {
  const { db } = requireDb(dependencies)
  const organizationContext = await loadOrganizationDigestContext(
    db,
    payload.organizationId
  )

  if (!organizationContext) {
    console.warn("Skipping weekly digest because organization is not in DB", {
      organizationId: payload.organizationId,
    })

    return {
      organizationId: payload.organizationId,
      sent: false,
      reason: "organization_not_found",
      sections: [],
      aiDigestMarkdown: null,
    }
  }

  const isoWeek = getIsoWeek(new Date())
  const aiDigest = organizationContext.availability.enabled
    ? await generateAndPersistArtifact({
        db,
        organizationId: organizationContext.organizationId,
        repositoryId: null,
        findingId: null,
        sourceKey: buildAiSourceKey({
          artifactType: "weekly_digest_summary",
          organizationId: organizationContext.organizationId,
          isoWeek,
        }),
        request: {
          artifactType: "weekly_digest_summary",
          organizationName: organizationContext.organizationName,
          newFindingsCount: organizationContext.newFindingsCount,
          resolvedFindingsCount: organizationContext.resolvedFindingsCount,
          openFixPrCount: organizationContext.openFixPrCount,
          topFindings: organizationContext.topFindings,
        },
        aiConfig: dependencies.aiConfig,
      })
    : null
  const digestEmail = buildWeeklyDigestEmail({
    organizationContext,
    aiDigestMarkdown: aiDigest?.contentMarkdown ?? null,
  })

  if (digestEmail.recipients.length === 0) {
    await db.insert(activityLogs).values({
      organizationId: payload.organizationId,
      actorType: "system",
      actorId: "worker",
      eventType: "digest.skipped_no_recipients",
      metadataJson: {
        message:
          "Weekly digest was skipped because no recipients are configured.",
        isoWeek,
      },
    })

    return {
      organizationId: payload.organizationId,
      sent: false,
      reason: "no_recipients",
      sections: digestEmail.sections,
      aiDigestMarkdown: aiDigest?.contentMarkdown ?? null,
    }
  }

  try {
    const emailSender = requireEmailSender(dependencies)
    const delivery = await emailSender.sendDigestEmail(digestEmail)

    await db.insert(activityLogs).values({
      organizationId: payload.organizationId,
      actorType: "system",
      actorId: "worker",
      eventType: "digest.sent",
      metadataJson: {
        message: `Weekly digest sent to ${digestEmail.recipients.length} recipient(s).`,
        isoWeek,
        recipientCount: digestEmail.recipients.length,
        emailId: delivery.id,
      },
    })

    return {
      organizationId: payload.organizationId,
      sent: true,
      recipientCount: digestEmail.recipients.length,
      emailId: delivery.id,
      sections: digestEmail.sections,
      aiDigestMarkdown: aiDigest?.contentMarkdown ?? null,
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown digest email error"

    await db.insert(activityLogs).values({
      organizationId: payload.organizationId,
      actorType: "system",
      actorId: "worker",
      eventType: "digest.failed",
      metadataJson: {
        message: "Weekly digest email delivery failed.",
        isoWeek,
        recipientCount: digestEmail.recipients.length,
        errorMessage,
      },
    })

    console.error("Weekly digest email delivery failed", {
      organizationId: payload.organizationId,
      errorMessage,
    })
    throw error
  }
}

export async function processAiGenerate(
  payload: AiGeneratePayload,
  dependencies: ProcessorDependencies = {}
) {
  if (payload.repositoryId && dependencies.db) {
    const repositoryContext = await loadRepositoryContext(
      dependencies.db,
      payload.repositoryId
    )

    if (!repositoryContext || !isAiAllowed(repositoryContext)) {
      return {
        skipped: true,
        reason: "ai_not_allowed",
      }
    }
  }

  return generateAndPersistArtifact({
    db: dependencies.db,
    organizationId: payload.organizationId,
    repositoryId: payload.repositoryId,
    findingId: payload.findingId,
    sourceKey: payload.sourceKey,
    request: payload.request,
    aiConfig: dependencies.aiConfig,
  })
}

type InstallationContext = {
  organizationId: string
  installationId: string
  githubInstallationId: number
  plan: BillingPlan
  billingStatus: BillingStatus
}

type RepositoryGitHubContext = {
  id: string
  organizationId: string
  installationId: string
  githubInstallationId: number
  ownerLogin: string
  name: string
  fullName: string
  defaultBranch: string
  isPrivate: boolean
  scanEnabled: boolean
  plan: BillingPlan
  billingStatus: BillingStatus
}

type SyncedRepository = {
  id: string
  organizationId: string
  installationId: string
  githubInstallationId: number
  ownerLogin: string
  name: string
  isPrivate: boolean
  fullName: string
  defaultBranch: string
  scanEnabled: boolean
  headSha?: string
}

type WorkflowRow = {
  id: string
  path: string
}

type PersistableFinding = WorkflowFinding & {
  workflowId: string | null
}

type WorkflowFile = {
  content: string
  sha: string
}

function requireDbAndGitHubConfig(dependencies: ProcessorDependencies): {
  db: AppDb
  githubAppConfig: GitHubAppConfig
} {
  if (!dependencies.db) {
    throw new Error(
      "Database dependency is required for GitHub-backed processing"
    )
  }

  if (!dependencies.githubAppConfig) {
    throw new Error(
      "GitHub App config is required for GitHub-backed processing"
    )
  }

  return {
    db: dependencies.db,
    githubAppConfig: dependencies.githubAppConfig,
  }
}

function requireDb(dependencies: ProcessorDependencies): {
  db: AppDb
} {
  if (!dependencies.db) {
    throw new Error("Database dependency is required for processing")
  }

  return {
    db: dependencies.db,
  }
}

function requireEmailSender(dependencies: ProcessorDependencies): EmailSender {
  if (!dependencies.emailSender) {
    throw new Error("Email sender dependency is required for digest delivery")
  }

  return dependencies.emailSender
}

async function loadInstallationContext({
  db,
  installationId,
  githubInstallationId,
}: {
  db: AppDb
  installationId: string
  githubInstallationId: number
}): Promise<InstallationContext | null> {
  const [installation] = await db
    .select({
      organizationId: installations.organizationId,
      installationId: installations.id,
      githubInstallationId: installations.githubInstallationId,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(installations)
    .innerJoin(
      organizations,
      eq(installations.organizationId, organizations.id)
    )
    .where(eq(installations.githubInstallationId, githubInstallationId))
    .limit(1)

  if (installation) {
    return installation
  }

  if (!isUuid(installationId)) {
    return null
  }

  const [installationById] = await db
    .select({
      organizationId: installations.organizationId,
      installationId: installations.id,
      githubInstallationId: installations.githubInstallationId,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(installations)
    .innerJoin(
      organizations,
      eq(installations.organizationId, organizations.id)
    )
    .where(eq(installations.id, installationId))
    .limit(1)

  return installationById ?? null
}

async function syncInstallationRepositories({
  db,
  installationOctokit,
  installationContext,
}: {
  db: AppDb
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  installationContext: InstallationContext
}): Promise<SyncedRepository[]> {
  const githubRepositories = await installationOctokit.paginate(
    "GET /installation/repositories",
    { per_page: 100 }
  )
  const syncedRepositories: SyncedRepository[] = []

  for (const repository of githubRepositories) {
    const [repositoryRow] = await db
      .insert(repositories)
      .values({
        organizationId: installationContext.organizationId,
        installationId: installationContext.installationId,
        githubRepoId: repository.id,
        ownerLogin: repository.owner.login,
        name: repository.name,
        fullName: repository.full_name,
        defaultBranch: repository.default_branch,
        isPrivate: repository.private,
        isArchived: repository.archived,
        isDisabled: repository.disabled,
        lastSyncedAt: sql`now()`,
      })
      .onConflictDoUpdate({
        target: repositories.githubRepoId,
        set: {
          organizationId: installationContext.organizationId,
          installationId: installationContext.installationId,
          ownerLogin: repository.owner.login,
          name: repository.name,
          fullName: repository.full_name,
          defaultBranch: repository.default_branch,
          isPrivate: repository.private,
          isArchived: repository.archived,
          isDisabled: repository.disabled,
          lastSyncedAt: sql`now()`,
          updatedAt: sql`now()`,
        },
      })
      .returning({
        id: repositories.id,
        installationId: repositories.installationId,
        ownerLogin: repositories.ownerLogin,
        name: repositories.name,
        isPrivate: repositories.isPrivate,
        fullName: repositories.fullName,
        defaultBranch: repositories.defaultBranch,
        scanEnabled: repositories.scanEnabled,
      })

    if (!repositoryRow || repository.archived || repository.disabled) {
      continue
    }

    syncedRepositories.push({
      id: repositoryRow.id,
      organizationId: installationContext.organizationId,
      installationId: repositoryRow.installationId,
      githubInstallationId: installationContext.githubInstallationId,
      ownerLogin: repositoryRow.ownerLogin,
      name: repositoryRow.name,
      isPrivate: repositoryRow.isPrivate,
      fullName: repositoryRow.fullName,
      defaultBranch: repositoryRow.defaultBranch,
      scanEnabled: repositoryRow.scanEnabled,
    })
  }

  const planSelection = selectPlanEligibleRepositories({
    plan: installationContext.plan,
    billingStatus: installationContext.billingStatus,
    repositories: [...syncedRepositories].sort((left, right) =>
      left.fullName.localeCompare(right.fullName)
    ),
  })
  await updateRepositoryScanEntitlements({
    db,
    organizationId: installationContext.organizationId,
    activeRepositoryIds: syncedRepositories.map((repository) => repository.id),
    eligibleRepositoryIds: planSelection.eligibleRepositories.map(
      (repository) => repository.id
    ),
  })
  await Promise.all(
    planSelection.eligibleRepositories.map(async (repository) => {
      try {
        await syncRepositoryWorkflows({
          db,
          installationOctokit,
          repository: {
            ...repository,
            plan: installationContext.plan,
            billingStatus: installationContext.billingStatus,
          },
        })
      } catch (error) {
        console.warn("Workflow discovery failed during installation sync", {
          repository: repository.fullName,
          error: error instanceof Error ? error.message : "Unknown error",
        })
      }
    })
  )

  return syncedRepositories
}

async function createQueuedScans({
  db,
  repositories: repositoryRows,
  triggerType,
}: {
  db: AppDb
  repositories: SyncedRepository[]
  triggerType: "installation" | "scheduled" | "manual" | "push" | "pull_request"
}) {
  if (repositoryRows.length === 0) {
    return []
  }

  const repositoriesToQueue =
    triggerType === "installation"
      ? await filterRepositoriesWithoutInstallationScan(db, repositoryRows)
      : repositoryRows
  const orderedRepositoriesToQueue = [...repositoriesToQueue].sort(
    (left, right) => left.fullName.localeCompare(right.fullName)
  )
  const organizationContext = await loadRepositorySelectionContext(
    db,
    orderedRepositoriesToQueue
  )
  const planEligibleRepositories = organizationContext
    ? selectPlanEligibleRepositories({
        plan: organizationContext.plan,
        billingStatus: organizationContext.billingStatus,
        repositories: orderedRepositoriesToQueue,
      }).eligibleRepositories
    : []

  if (planEligibleRepositories.length === 0) {
    return []
  }

  const scanRows = await db
    .insert(scans)
    .values(
      planEligibleRepositories.map((repository) => ({
        repositoryId: repository.id,
        triggerType,
        status: "queued" as const,
        headSha: repository.headSha ?? null,
      }))
    )
    .returning({
      repositoryId: scans.repositoryId,
      scanId: scans.id,
      triggerType: scans.triggerType,
      headSha: scans.headSha,
    })

  return scanRows.map((scan) => ({
    ...scan,
    installationId:
      planEligibleRepositories.find(
        (repository) => repository.id === scan.repositoryId
      )?.installationId ?? "",
  }))
}

async function filterRepositoriesWithoutInstallationScan(
  db: AppDb,
  repositoryRows: SyncedRepository[]
) {
  const existingScanRows = await db
    .select({ repositoryId: scans.repositoryId })
    .from(scans)
    .where(
      and(
        inArray(
          scans.repositoryId,
          repositoryRows.map((repository) => repository.id)
        ),
        eq(scans.triggerType, "installation")
      )
    )
  const existingRepositoryIds = new Set(
    existingScanRows.map((scan) => scan.repositoryId)
  )

  return repositoryRows.filter(
    (repository) => !existingRepositoryIds.has(repository.id)
  )
}

async function loadRepositorySelectionContext(
  db: AppDb,
  repositoryRows: SyncedRepository[]
): Promise<{ plan: BillingPlan; billingStatus: BillingStatus } | null> {
  const firstRepository = repositoryRows[0]

  if (!firstRepository) {
    return null
  }

  const [organization] = await db
    .select({
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(repositories)
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(eq(repositories.id, firstRepository.id))
    .limit(1)

  return organization ?? null
}

async function updateRepositoryScanEntitlements({
  db,
  organizationId,
  activeRepositoryIds,
  eligibleRepositoryIds,
}: {
  db: AppDb
  organizationId: string
  activeRepositoryIds: string[]
  eligibleRepositoryIds: string[]
}) {
  if (activeRepositoryIds.length === 0) {
    return
  }

  const eligibleRepositoryIdSet = new Set(eligibleRepositoryIds)
  await Promise.all(
    activeRepositoryIds.map((repositoryId) =>
      db
        .update(repositories)
        .set({
          scanEnabled: eligibleRepositoryIdSet.has(repositoryId),
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(repositories.id, repositoryId),
            eq(repositories.organizationId, organizationId)
          )
        )
    )
  )
}

async function loadRepositoryGitHubContext(
  db: AppDb,
  repositoryId: string
): Promise<RepositoryGitHubContext | null> {
  const [repository] = await db
    .select({
      id: repositories.id,
      organizationId: repositories.organizationId,
      installationId: repositories.installationId,
      githubInstallationId: installations.githubInstallationId,
      ownerLogin: repositories.ownerLogin,
      name: repositories.name,
      fullName: repositories.fullName,
      defaultBranch: repositories.defaultBranch,
      isPrivate: repositories.isPrivate,
      scanEnabled: repositories.scanEnabled,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(repositories)
    .innerJoin(installations, eq(repositories.installationId, installations.id))
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(eq(repositories.id, repositoryId))
    .limit(1)

  return repository ?? null
}

function isRepositoryEligibleForPlan(
  repositoryContext: RepositoryGitHubContext
) {
  if (!repositoryContext.scanEnabled) {
    return false
  }

  if (
    repositoryContext.isPrivate &&
    !hasPaidPlanAccess({
      plan: repositoryContext.plan,
      billingStatus: repositoryContext.billingStatus,
    })
  ) {
    return false
  }

  return true
}

async function syncRepositoryWorkflows({
  db,
  installationOctokit,
  repository,
}: {
  db: AppDb
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: RepositoryGitHubContext
}): Promise<WorkflowRow[]> {
  const workflowFiles = await listWorkflowFiles({
    installationOctokit,
    repository,
  })

  if (workflowFiles.length === 0) {
    return []
  }

  const workflowRows: WorkflowRow[] = []

  for (const workflowFile of workflowFiles) {
    const [workflowRow] = await db
      .insert(workflows)
      .values({
        repositoryId: repository.id,
        path: workflowFile.path,
        latestBlobSha: workflowFile.sha,
      })
      .onConflictDoUpdate({
        target: [workflows.repositoryId, workflows.path],
        set: {
          latestBlobSha: workflowFile.sha,
          updatedAt: sql`now()`,
        },
      })
      .returning({ id: workflows.id, path: workflows.path })

    if (workflowRow) {
      workflowRows.push(workflowRow)
    }
  }

  return workflowRows
}

async function listWorkflowFiles({
  installationOctokit,
  repository,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: RepositoryGitHubContext
}): Promise<Array<{ path: string; sha: string }>> {
  try {
    const { data } = await installationOctokit.rest.repos.getContent({
      owner: repository.ownerLogin,
      repo: repository.name,
      path: ".github/workflows",
      ref: repository.defaultBranch,
    })

    if (!Array.isArray(data)) {
      return []
    }

    return data
      .filter((item) => item.type === "file" && isWorkflowPath(item.path))
      .map((item) => ({
        path: item.path,
        sha: item.sha,
      }))
  } catch (error) {
    if (isGitHubStatus(error, 404)) {
      return []
    }

    throw error
  }
}

async function fetchWorkflowContent({
  installationOctokit,
  repository,
  path,
  ref,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: RepositoryGitHubContext
  path: string
  ref: string
}): Promise<string | null> {
  const file = await fetchWorkflowFile({
    installationOctokit,
    repository,
    path,
    ref,
  })

  return file?.content ?? null
}

async function fetchWorkflowFile({
  installationOctokit,
  repository,
  path,
  ref,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: RepositoryGitHubContext
  path: string
  ref: string
}): Promise<WorkflowFile | null> {
  try {
    const { data } = await installationOctokit.rest.repos.getContent({
      owner: repository.ownerLogin,
      repo: repository.name,
      path,
      ref,
    })

    if (Array.isArray(data) || data.type !== "file" || !("content" in data)) {
      return null
    }

    return {
      content: Buffer.from(data.content, "base64").toString("utf8"),
      sha: data.sha,
    }
  } catch (error) {
    if (isGitHubStatus(error, 404)) {
      return null
    }

    throw error
  }
}

async function fetchPullRequestWorkflowPaths({
  installationOctokit,
  repository,
  pullRequestNumber,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: RepositoryGitHubContext
  pullRequestNumber: number
}) {
  const files = await installationOctokit.paginate(
    "GET /repos/{owner}/{repo}/pulls/{pull_number}/files",
    {
      owner: repository.ownerLogin,
      repo: repository.name,
      pull_number: pullRequestNumber,
      per_page: 100,
    }
  )

  return files.map((file) => file.filename).filter(isWorkflowPath)
}

async function loadPolicyContext(db: AppDb, repositoryId: string) {
  const [repository] = await db
    .select({ organizationId: repositories.organizationId })
    .from(repositories)
    .where(eq(repositories.id, repositoryId))
    .limit(1)

  if (!repository) {
    return {
      orgPolicy: defaultOrgPolicy,
      repoOverride: undefined,
    }
  }

  const [[policyRow], [overrideRow]] = await Promise.all([
    db
      .select({ policyJson: orgPolicies.policyJson })
      .from(orgPolicies)
      .where(eq(orgPolicies.organizationId, repository.organizationId))
      .orderBy(desc(orgPolicies.updatedAt))
      .limit(1),
    db
      .select({ overrideJson: repoPolicyOverrides.overrideJson })
      .from(repoPolicyOverrides)
      .where(eq(repoPolicyOverrides.repositoryId, repositoryId))
      .orderBy(desc(repoPolicyOverrides.updatedAt))
      .limit(1),
  ])

  const orgPolicyResult = policyRow
    ? orgPolicySchema.safeParse(policyRow.policyJson)
    : null
  const repoOverrideResult = overrideRow
    ? repoPolicyOverrideSchema.safeParse(overrideRow.overrideJson)
    : null

  return {
    orgPolicy: orgPolicyResult?.success
      ? orgPolicyResult.data
      : defaultOrgPolicy,
    repoOverride: repoOverrideResult?.success
      ? repoOverrideResult.data
      : undefined,
  }
}

async function createPullRequestCheckRun({
  installationOctokit,
  repository,
  headSha,
  conclusion,
  findings,
  blockingFindingCount,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  repository: RepositoryGitHubContext
  headSha: string
  conclusion: "success" | "failure"
  findings: WorkflowFinding[]
  blockingFindingCount: number
}) {
  const fixableFindingCount = findings.filter(
    (finding) => finding.autofixSupported
  ).length
  const assistedFindingCount = findings.filter(
    (finding) => !finding.autofixSupported && finding.fixMode === "assisted"
  ).length
  const warningFindingCount = findings.length - blockingFindingCount
  const summary =
    findings.length === 0
      ? "ActionPin found no policy-enabled GitHub Actions findings in changed workflow files."
      : [
          `ActionPin found ${findings.length} policy-enabled finding(s).`,
          `${blockingFindingCount} blocking, ${warningFindingCount} warning/advisory, ${fixableFindingCount} auto-fix ready, ${assistedFindingCount} guided fix.`,
        ].join(" ")

  await installationOctokit.rest.checks.create({
    owner: repository.ownerLogin,
    repo: repository.name,
    name: "ActionPin workflow security",
    head_sha: headSha,
    status: "completed",
    conclusion,
    completed_at: new Date().toISOString(),
    output: {
      title:
        conclusion === "failure"
          ? "Blocking workflow security findings"
          : "Workflow security scan passed",
      summary,
      annotations: findings.slice(0, 50).map((finding) => ({
        path: finding.filePath,
        start_line: finding.lineStart ?? 1,
        end_line: finding.lineEnd ?? finding.lineStart ?? 1,
        annotation_level:
          finding.severity === "critical" ? "failure" : "warning",
        message: finding.summary,
        title: finding.title,
      })),
    },
  })
}

async function persistScanFindings({
  db,
  scanId,
  repositoryId,
  findings,
}: {
  db: AppDb
  scanId: string
  repositoryId: string
  findings: PersistableFinding[]
}): Promise<PersistableFinding[]> {
  const fingerprints = findings.map((finding) => finding.fingerprint)
  const existingFindings =
    fingerprints.length > 0
      ? await db
          .select({
            fingerprint: dbFindings.fingerprint,
            status: dbFindings.status,
          })
          .from(dbFindings)
          .where(
            and(
              eq(dbFindings.repositoryId, repositoryId),
              inArray(dbFindings.fingerprint, fingerprints)
            )
          )
      : []
  const existingStatuses = new Map(
    existingFindings.map((finding) => [finding.fingerprint, finding.status])
  )

  for (const finding of findings) {
    const status = nextSeenFindingStatus(
      existingStatuses.get(finding.fingerprint)
    )
    await db
      .insert(dbFindings)
      .values({
        repositoryId,
        workflowId: finding.workflowId,
        scanId,
        ruleKey: finding.ruleKey,
        severity: finding.severity,
        status,
        fingerprint: finding.fingerprint,
        title: finding.title,
        summary: finding.summary,
        detailsMarkdown: finding.detailsMarkdown,
        filePath: finding.filePath,
        lineStart: finding.lineStart,
        lineEnd: finding.lineEnd,
        autofixSupported: finding.autofixSupported,
        autofixState: finding.autofixSupported ? "available" : null,
        lastSeenAt: sql`now()`,
      })
      .onConflictDoUpdate({
        target: [dbFindings.repositoryId, dbFindings.fingerprint],
        set: {
          workflowId: finding.workflowId,
          scanId,
          ruleKey: finding.ruleKey,
          severity: finding.severity,
          status,
          title: finding.title,
          summary: finding.summary,
          detailsMarkdown: finding.detailsMarkdown,
          filePath: finding.filePath,
          lineStart: finding.lineStart,
          lineEnd: finding.lineEnd,
          autofixSupported: finding.autofixSupported,
          autofixState: finding.autofixSupported ? "available" : null,
          lastSeenAt: sql`now()`,
          updatedAt: sql`now()`,
        },
      })
  }

  const obsoleteCondition =
    fingerprints.length > 0
      ? and(
          eq(dbFindings.repositoryId, repositoryId),
          eq(dbFindings.status, "open"),
          not(inArray(dbFindings.fingerprint, fingerprints))
        )
      : and(
          eq(dbFindings.repositoryId, repositoryId),
          eq(dbFindings.status, "open")
        )

  if (obsoleteCondition) {
    await db
      .update(dbFindings)
      .set({
        status: "obsolete",
        updatedAt: sql`now()`,
      })
      .where(obsoleteCondition)
  }

  console.info("Persisted repository findings", {
    repositoryId,
    scanId,
    currentFindingCount: findings.length,
  })

  return findings
}

async function loadFixableFindings({
  db,
  repositoryId,
  findingIds,
}: {
  db: AppDb
  repositoryId: string
  findingIds: string[]
}): Promise<WorkflowFinding[]> {
  const rows = await db
    .select({
      ruleKey: dbFindings.ruleKey,
      title: dbFindings.title,
      severity: dbFindings.severity,
      status: dbFindings.status,
      fingerprint: dbFindings.fingerprint,
      summary: dbFindings.summary,
      detailsMarkdown: dbFindings.detailsMarkdown,
      filePath: dbFindings.filePath,
      lineStart: dbFindings.lineStart,
      lineEnd: dbFindings.lineEnd,
      autofixSupported: dbFindings.autofixSupported,
    })
    .from(dbFindings)
    .where(
      and(
        eq(dbFindings.repositoryId, repositoryId),
        eq(dbFindings.status, "open"),
        eq(dbFindings.autofixSupported, true),
        inArray(dbFindings.id, findingIds)
      )
    )

  return rows.map((row) => ({
    ...row,
    ruleKey: row.ruleKey as WorkflowFinding["ruleKey"],
    offendingSnippet: null,
    fixMode: "deterministic" as FixMode,
    recommendedFix: "",
    semanticLocation: "",
  }))
}

async function loadRemediationRunFindings({
  db,
  payload,
}: {
  db: AppDb
  payload: RemediationRunPayload
}) {
  const filters = [
    eq(repositories.organizationId, payload.organizationId),
    eq(repositories.scanEnabled, true),
    eq(dbFindings.status, "open"),
    eq(dbFindings.autofixSupported, true),
  ]

  if (payload.scope === "repository") {
    filters.push(eq(dbFindings.repositoryId, payload.repositoryId))
  }

  return db
    .select({
      id: dbFindings.id,
      repositoryId: dbFindings.repositoryId,
      installationId: repositories.installationId,
      ruleKey: dbFindings.ruleKey,
    })
    .from(dbFindings)
    .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
    .where(and(...filters))
    .orderBy(dbFindings.repositoryId, dbFindings.filePath, dbFindings.ruleKey)
}

async function completeRemediationRun({
  db,
  payload,
  status,
  summary,
}: {
  db: AppDb
  payload: RemediationRunPayload
  status: "succeeded" | "partial" | "failed" | "skipped" | "blocked"
  summary: Record<string, unknown>
}) {
  await db
    .update(remediationRuns)
    .set({
      status,
      summaryJson: summary,
      completedAt: new Date(),
      updatedAt: sql`now()`,
    })
    .where(eq(remediationRuns.id, payload.remediationRunId))

  await db.insert(activityLogs).values({
    organizationId: payload.organizationId,
    repositoryId: payload.scope === "repository" ? payload.repositoryId : null,
    actorType: "user",
    actorId: payload.requestedByUserId,
    eventType: `remediation_run.${status}`,
    metadataJson: {
      message: `Safe hardening run ${status}.`,
      remediationRunId: payload.remediationRunId,
      ...summary,
    },
  })
}

async function markRemediationRunFindings({
  db,
  remediationRunId,
  findingIds,
  result,
  metadataJson,
}: {
  db: AppDb
  remediationRunId: string
  findingIds: string[]
  result: "applied" | "failed" | "skipped"
  metadataJson: unknown
}) {
  if (findingIds.length === 0) {
    return
  }

  await db
    .update(remediationRunFindings)
    .set({
      result,
      metadataJson,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(remediationRunFindings.remediationRunId, remediationRunId),
        inArray(remediationRunFindings.findingId, findingIds)
      )
    )
}

function groupRowsBy<TValue, TKey>(
  rows: TValue[],
  readKey: (row: TValue) => TKey
): Map<TKey, TValue[]> {
  const groupedRows = new Map<TKey, TValue[]>()

  for (const row of rows) {
    const key = readKey(row)
    groupedRows.set(key, [...(groupedRows.get(key) ?? []), row])
  }

  return groupedRows
}

export function summarizeRemediationRunResults({
  repositoryCount,
  findingCount,
  results,
}: {
  repositoryCount: number
  findingCount: number
  results: Array<{
    created?: boolean
    pullRequestUrl?: string | null
    reason?: string
  }>
}): {
  status: "succeeded" | "partial" | "failed" | "skipped"
  repositoryCount: number
  findingCount: number
  pullRequestCount: number
  failedCount: number
  skippedCount: number
} {
  const pullRequestCount = results.filter(
    (result) => result.pullRequestUrl
  ).length
  const failedCount = results.filter(
    (result) =>
      result.reason &&
      result.reason !== "plan_limit" &&
      result.reason !== "no_changes"
  ).length
  const skippedCount = results.filter(
    (result) =>
      result.created === false &&
      (result.reason === "plan_limit" || result.reason === "no_changes")
  ).length
  const status =
    pullRequestCount === 0 && failedCount === 0
      ? "skipped"
      : pullRequestCount === 0
        ? "failed"
        : failedCount > 0 ||
            skippedCount > 0 ||
            pullRequestCount < repositoryCount
          ? "partial"
          : "succeeded"

  return {
    status,
    repositoryCount,
    findingCount,
    pullRequestCount,
    failedCount,
    skippedCount,
  }
}

function groupFindingsByPath(findings: WorkflowFinding[]) {
  const groupedFindings = new Map<string, WorkflowFinding[]>()

  for (const finding of findings) {
    groupedFindings.set(finding.filePath, [
      ...(groupedFindings.get(finding.filePath) ?? []),
      finding,
    ])
  }

  return groupedFindings
}

async function resolveActionShas({
  installationOctokit,
  findings,
}: {
  installationOctokit: ReturnType<typeof createInstallationOctokit>
  findings: WorkflowFinding[]
}) {
  const actionRefs = findings
    .filter((finding) => finding.ruleKey === "unpinned-third-party-action")
    .map((finding) => finding.semanticLocation.replace(/^uses:/u, ""))
    .filter((actionRef) => actionRef.includes("@"))
  const resolvedActionShas: Record<string, string> = {}

  for (const actionRef of actionRefs) {
    const [repositoryName, ref] = actionRef.split("@")
    const [owner, repo] = repositoryName?.split("/") ?? []

    if (!owner || !repo || !ref) {
      continue
    }

    try {
      const { data } = await installationOctokit.rest.repos.getCommit({
        owner,
        repo,
        ref,
      })
      resolvedActionShas[actionRef] = data.sha
    } catch (error) {
      console.warn("Could not resolve action ref for autofix", {
        actionRef,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }
  }

  return resolvedActionShas
}

function isGitHubStatus(error: unknown, status: number) {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === status
  )
}

function mergeConfidence(
  currentConfidence: "high" | "medium" | "low" | null,
  nextConfidence: "high" | "medium" | "low" | null
) {
  if (!currentConfidence) {
    return nextConfidence
  }

  if (!nextConfidence) {
    return currentConfidence
  }

  const confidenceRank = {
    high: 3,
    medium: 2,
    low: 1,
  } as const

  return confidenceRank[nextConfidence] < confidenceRank[currentConfidence]
    ? nextConfidence
    : currentConfidence
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    value
  )
}

async function buildAiJobsForFindings({
  db,
  repositoryId,
  findings,
}: {
  db?: AppDb
  repositoryId: string
  findings: WorkflowFinding[]
}): Promise<AiGeneratePayload[]> {
  const repositoryContext = await loadRepositoryContext(db, repositoryId)

  if (!repositoryContext || !isAiAllowed(repositoryContext)) {
    return []
  }

  return findings.flatMap((finding) => {
    const findingId = finding.fingerprint
    const explainerJob = buildFindingAiPayload({
      repositoryContext,
      finding,
      findingId,
      artifactType: "finding_explainer",
    })

    if (finding.autofixSupported) {
      return [explainerJob]
    }

    return [
      explainerJob,
      buildFindingAiPayload({
        repositoryContext,
        finding,
        findingId,
        artifactType:
          finding.fixMode === "assisted"
            ? "assisted_remediation"
            : "remediation_plan",
      }),
    ]
  })
}

function buildFindingAiPayload({
  repositoryContext,
  finding,
  findingId,
  artifactType,
}: {
  repositoryContext: RepositoryContext
  finding: WorkflowFinding
  findingId: string
  artifactType:
    | "finding_explainer"
    | "remediation_plan"
    | "assisted_remediation"
}): AiGeneratePayload {
  return {
    organizationId: repositoryContext.organizationId,
    repositoryId: repositoryContext.repositoryId,
    findingId: null,
    artifactType,
    sourceKey: buildAiSourceKey({
      artifactType,
      findingId,
    }),
    request: {
      artifactType,
      finding,
      repositoryFullName: repositoryContext.repositoryFullName,
      workflowSnippet: finding.offendingSnippet,
    },
  }
}

async function generateAndPersistArtifact({
  db,
  organizationId,
  repositoryId,
  findingId,
  sourceKey,
  request,
  aiConfig,
}: {
  db?: AppDb
  organizationId: string
  repositoryId: string | null
  findingId: string | null
  sourceKey: string
  request: GenerateAiArtifactInput
  aiConfig?: AiGenerationConfig
}) {
  const pendingHash = hashAiInput(request)

  if (db) {
    await db
      .insert(aiArtifacts)
      .values({
        organizationId,
        repositoryId,
        findingId,
        artifactType: request.artifactType,
        sourceKey,
        inputHash: pendingHash,
        status: "pending",
        structuredJson: {},
      })
      .onConflictDoUpdate({
        target: [aiArtifacts.artifactType, aiArtifacts.sourceKey],
        set: {
          inputHash: pendingHash,
          status: "pending",
          updatedAt: sql`now()`,
        },
      })
  }

  const artifact = await generateAiArtifact(request, aiConfig)

  if (db) {
    await db
      .insert(aiArtifacts)
      .values({
        organizationId,
        repositoryId,
        findingId,
        artifactType: artifact.artifactType,
        sourceKey,
        inputHash: artifact.inputHash,
        status: "ready",
        title: artifact.title,
        summary: artifact.summary,
        contentMarkdown: artifact.contentMarkdown,
        structuredJson: artifact.structuredJson,
        model: artifact.model,
        generatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [aiArtifacts.artifactType, aiArtifacts.sourceKey],
        set: {
          inputHash: artifact.inputHash,
          status: "ready",
          title: artifact.title,
          summary: artifact.summary,
          contentMarkdown: artifact.contentMarkdown,
          structuredJson: artifact.structuredJson,
          model: artifact.model,
          lastError: null,
          generatedAt: new Date(),
          updatedAt: sql`now()`,
        },
      })
  }

  return artifact
}

interface RepositoryContext {
  organizationId: string
  organizationName: string
  repositoryId: string
  repositoryFullName: string
  isPrivate: boolean
  aiPrivateRepoOptIn: boolean
  plan: BillingPlan
  billingStatus: BillingStatus
}

async function loadRepositoryContext(
  db: AppDb | undefined,
  repositoryId: string
): Promise<RepositoryContext | null> {
  if (!db) {
    return null
  }

  const [row] = await db
    .select({
      organizationId: organizations.id,
      organizationName: organizations.displayName,
      repositoryId: repositories.id,
      repositoryFullName: repositories.fullName,
      isPrivate: repositories.isPrivate,
      aiPrivateRepoOptIn: organizations.aiPrivateRepoOptIn,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(repositories)
    .innerJoin(organizations, eq(repositories.organizationId, organizations.id))
    .where(eq(repositories.id, repositoryId))
    .limit(1)

  return row ?? null
}

function isAiAllowed(context: RepositoryContext) {
  return evaluateAiAvailability({
    plan: context.plan,
    billingStatus: context.billingStatus,
    isPrivate: context.isPrivate,
    aiPrivateRepoOptIn: context.aiPrivateRepoOptIn,
  }).enabled
}

async function loadOrganizationDigestContext(
  db: AppDb,
  organizationId: string
) {
  const [organization] = await db
    .select({
      organizationId: organizations.id,
      organizationName: organizations.displayName,
      plan: organizations.plan,
      billingStatus: organizations.billingStatus,
    })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)

  if (!organization) {
    return null
  }

  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const [
    latestPolicy,
    memberRows,
    topFindingRows,
    newFindingsRow,
    resolvedFindingsRow,
    openFixPrRow,
  ] = await Promise.all([
    db
      .select({ policyJson: orgPolicies.policyJson })
      .from(orgPolicies)
      .where(eq(orgPolicies.organizationId, organization.organizationId))
      .orderBy(desc(orgPolicies.updatedAt))
      .limit(1),
    db
      .select({ email: users.email })
      .from(organizationMemberships)
      .innerJoin(users, eq(organizationMemberships.userId, users.id))
      .where(
        eq(organizationMemberships.organizationId, organization.organizationId)
      ),
    db
      .select({
        title: dbFindings.title,
        ruleKey: dbFindings.ruleKey,
        severity: dbFindings.severity,
        repository: repositories.fullName,
        filePath: dbFindings.filePath,
        summary: dbFindings.summary,
        autofixSupported: dbFindings.autofixSupported,
      })
      .from(dbFindings)
      .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
      .where(
        and(
          eq(repositories.organizationId, organization.organizationId),
          eq(dbFindings.status, "open")
        )
      )
      .orderBy(desc(dbFindings.lastSeenAt))
      .limit(8),
    db
      .select({
        count: sql<number>`cast(count(${dbFindings.id}) as int)`,
      })
      .from(dbFindings)
      .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
      .where(
        and(
          eq(repositories.organizationId, organization.organizationId),
          eq(dbFindings.status, "open"),
          sql`${dbFindings.firstSeenAt} >= ${oneWeekAgo}`
        )
      ),
    db
      .select({
        count: sql<number>`cast(count(${dbFindings.id}) as int)`,
      })
      .from(dbFindings)
      .innerJoin(repositories, eq(dbFindings.repositoryId, repositories.id))
      .where(
        and(
          eq(repositories.organizationId, organization.organizationId),
          inArray(dbFindings.status, ["fixed", "obsolete"]),
          sql`${dbFindings.updatedAt} >= ${oneWeekAgo}`
        )
      ),
    db
      .select({
        count: sql<number>`cast(count(${fixPullRequests.id}) as int)`,
      })
      .from(fixPullRequests)
      .innerJoin(
        repositories,
        eq(fixPullRequests.repositoryId, repositories.id)
      )
      .where(
        and(
          eq(repositories.organizationId, organization.organizationId),
          eq(fixPullRequests.status, "open")
        )
      ),
  ])
  const policy = orgPolicySchema.parse(
    latestPolicy[0]?.policyJson ?? defaultOrgPolicy
  )
  const policyRecipients = normalizeEmailRecipients(policy.digestRecipients)
  const memberRecipients = normalizeEmailRecipients(
    memberRows.map((row) => row.email)
  )
  const recipients =
    policyRecipients.length > 0 ? policyRecipients : memberRecipients

  const topFindings: FindingSummaryInput[] = topFindingRows.map((row) => ({
    title: row.title,
    ruleKey: row.ruleKey as FindingSummaryInput["ruleKey"],
    severity: row.severity,
    repository: row.repository,
    filePath: row.filePath,
    summary: row.summary,
    autofixSupported: row.autofixSupported,
  }))

  return {
    ...organization,
    recipients,
    newFindingsCount: newFindingsRow[0]?.count ?? 0,
    resolvedFindingsCount: resolvedFindingsRow[0]?.count ?? 0,
    openFixPrCount: openFixPrRow[0]?.count ?? 0,
    topFindings,
    availability: evaluateAiAvailability({
      plan: organization.plan,
      billingStatus: organization.billingStatus,
      isPrivate: false,
      aiPrivateRepoOptIn: true,
    }),
  }
}

type OrganizationDigestContext = NonNullable<
  Awaited<ReturnType<typeof loadOrganizationDigestContext>>
>

type WeeklyDigestEmail = DigestEmail & {
  sections: string[]
}

export function buildWeeklyDigestEmail({
  aiDigestMarkdown,
  organizationContext,
}: {
  aiDigestMarkdown: string | null
  organizationContext: Pick<
    OrganizationDigestContext,
    | "newFindingsCount"
    | "openFixPrCount"
    | "organizationId"
    | "organizationName"
    | "recipients"
    | "resolvedFindingsCount"
    | "topFindings"
  >
}): WeeklyDigestEmail {
  const sections = [
    "posture changes",
    "new findings",
    "resolved findings",
    "fix opportunities",
  ]
  const topFindingLines =
    organizationContext.topFindings.length > 0
      ? organizationContext.topFindings.map(
          (finding) =>
            `- [${finding.severity}] ${finding.repository}:${finding.filePath} - ${finding.title}`
        )
      : ["- No open findings currently need attention."]
  const summaryLines = [
    `New open findings: ${organizationContext.newFindingsCount}`,
    `Resolved findings: ${organizationContext.resolvedFindingsCount}`,
    `Open fix PRs: ${organizationContext.openFixPrCount}`,
  ]
  const text = [
    `${organizationContext.organizationName} weekly ActionPin digest`,
    "",
    ...summaryLines,
    "",
    "Top findings",
    ...topFindingLines,
    ...(aiDigestMarkdown ? ["", "AI summary", aiDigestMarkdown] : []),
  ].join("\n")
  const htmlTopFindings =
    organizationContext.topFindings.length > 0
      ? `<ul>${organizationContext.topFindings
          .map(
            (finding) =>
              `<li><strong>${escapeHtml(finding.severity)}</strong> ${escapeHtml(
                finding.repository
              )}:${escapeHtml(finding.filePath)} - ${escapeHtml(
                finding.title
              )}</li>`
          )
          .join("")}</ul>`
      : "<p>No open findings currently need attention.</p>"
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #20241f;">
      <h1 style="font-size: 20px; margin: 0 0 16px;">${escapeHtml(
        organizationContext.organizationName
      )} weekly ActionPin digest</h1>
      <ul>
        <li>New open findings: ${organizationContext.newFindingsCount}</li>
        <li>Resolved findings: ${organizationContext.resolvedFindingsCount}</li>
        <li>Open fix PRs: ${organizationContext.openFixPrCount}</li>
      </ul>
      <h2 style="font-size: 16px; margin: 24px 0 8px;">Top findings</h2>
      ${htmlTopFindings}
      ${
        aiDigestMarkdown
          ? `<h2 style="font-size: 16px; margin: 24px 0 8px;">AI summary</h2><p>${escapeHtml(
              aiDigestMarkdown
            ).replaceAll("\n", "<br />")}</p>`
          : ""
      }
    </div>
  `

  return {
    html,
    organizationId: organizationContext.organizationId,
    recipients: organizationContext.recipients,
    sections,
    subject: `ActionPin weekly digest for ${organizationContext.organizationName}`,
    text,
  }
}

function normalizeEmailRecipients(recipients: string[]) {
  return Array.from(
    new Set(
      recipients
        .map((recipient) => recipient.trim().toLowerCase())
        .filter((recipient) => recipient.length > 0)
    )
  )
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function getIsoWeek(date: Date) {
  const target = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  )
  const dayNumber = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const weekNumber = Math.ceil(
    ((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  )

  return `${target.getUTCFullYear()}-W${String(weekNumber).padStart(2, "0")}`
}
