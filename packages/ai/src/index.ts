import { createHash } from "node:crypto"

import { generateObject } from "ai"
import { z } from "zod"

import {
  aiFindingExplainerSchema,
  aiPolicyRecommendationSchema,
  aiPrReviewSummarySchema,
  aiRemediationPlanSchema,
  aiWeeklyDigestSummarySchema,
  assistedRemediationSchema,
  type AiArtifactType,
  type BillingPlan,
  type BillingStatus,
  type Severity,
  type WorkflowFinding,
  type RuleKey,
  isFeatureEnabledForPlan,
} from "@workspace/types"

export const defaultGeneralModel = "openai/gpt-5.4"
export const defaultFastModel = "openai/gpt-5.4-mini"

export type GenerateAiArtifactInput =
  | {
      artifactType: "finding_explainer"
      model?: string
      finding: WorkflowFinding
      repositoryFullName: string
      workflowSnippet: string | null
    }
  | {
      artifactType: "remediation_plan"
      model?: string
      finding: WorkflowFinding
      repositoryFullName: string
      workflowSnippet: string | null
    }
  | {
      artifactType: "assisted_remediation"
      model?: string
      finding: WorkflowFinding
      repositoryFullName: string
      workflowSnippet: string | null
    }
  | {
      artifactType: "pr_review_summary"
      model?: string
      repositoryFullName: string
      pullRequestNumber: number
      changedWorkflowPaths: string[]
      findingSummaries: FindingSummaryInput[]
      conclusion: "success" | "failure" | "neutral"
    }
  | {
      artifactType: "weekly_digest_summary"
      model?: string
      organizationName: string
      newFindingsCount: number
      resolvedFindingsCount: number
      openFixPrCount: number
      topFindings: FindingSummaryInput[]
    }
  | {
      artifactType: "policy_recommendation"
      model?: string
      organizationName: string
      findingsByRule: Partial<Record<RuleKey, number>>
      currentPolicyModes: Partial<Record<RuleKey, string>>
    }

export interface FindingSummaryInput {
  title: string
  ruleKey: RuleKey
  severity: Severity
  repository: string
  filePath: string
  summary: string
  autofixSupported: boolean
}

export interface GenerateAiArtifactResult {
  artifactType: AiArtifactType
  title: string
  summary: string
  contentMarkdown: string
  structuredJson: unknown
  model: string
  inputHash: string
  usedFallback: boolean
}

export interface AiGenerationConfig {
  gatewayApiKey?: string
  generalModel?: string
  fastModel?: string
}

export function evaluateAiAvailability({
  plan,
  billingStatus,
  isPrivate,
  aiPrivateRepoOptIn,
}: {
  plan: BillingPlan
  billingStatus: BillingStatus
  isPrivate: boolean
  aiPrivateRepoOptIn: boolean
}) {
  if (
    !isFeatureEnabledForPlan({
      plan,
      billingStatus,
      feature: "aiEnabled",
    })
  ) {
    return {
      enabled: false,
      reason: "paid_plan_required" as const,
    }
  }

  if (isPrivate && !aiPrivateRepoOptIn) {
    return {
      enabled: false,
      reason: "private_repo_opt_in_required" as const,
    }
  }

  return {
    enabled: true,
    reason: "available" as const,
  }
}

export function buildAiSourceKey(input: {
  artifactType: AiArtifactType
  organizationId?: string
  repositoryId?: string
  findingId?: string
  pullRequestNumber?: number
  headSha?: string
  isoWeek?: string
  snapshotHash?: string
}) {
  if (
    input.artifactType === "finding_explainer" ||
    input.artifactType === "remediation_plan" ||
    input.artifactType === "assisted_remediation"
  ) {
    const prefix =
      input.artifactType === "finding_explainer"
        ? "finding"
        : input.artifactType === "assisted_remediation"
          ? "assisted"
          : "remediation"

    return `${prefix}:${requiredValue(input.findingId, "findingId")}`
  }

  if (input.artifactType === "pr_review_summary") {
    return `pr:${requiredValue(input.repositoryId, "repositoryId")}:${requiredValue(input.pullRequestNumber, "pullRequestNumber")}:${requiredValue(input.headSha, "headSha")}`
  }

  if (input.artifactType === "weekly_digest_summary") {
    return `digest:${requiredValue(input.organizationId, "organizationId")}:${requiredValue(input.isoWeek, "isoWeek")}`
  }

  return `policy:${requiredValue(input.organizationId, "organizationId")}:${requiredValue(input.snapshotHash, "snapshotHash")}`
}

export function hashAiInput(input: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify(sortJson(input)))
    .digest("hex")
}

export async function generateAiArtifact(
  input: GenerateAiArtifactInput,
  config: AiGenerationConfig = {}
): Promise<GenerateAiArtifactResult> {
  const model = selectModel(input, config)
  const inputHash = hashAiInput(input)

  if (!config.gatewayApiKey && !process.env.AI_GATEWAY_API_KEY) {
    return buildFallbackArtifact(input, model, inputHash)
  }

  try {
    if (config.gatewayApiKey && !process.env.AI_GATEWAY_API_KEY) {
      process.env.AI_GATEWAY_API_KEY = config.gatewayApiKey
    }

    return await generateStructuredArtifact(input, model, inputHash)
  } catch {
    return buildFallbackArtifact(input, model, inputHash)
  }
}

async function generateStructuredArtifact(
  input: GenerateAiArtifactInput,
  model: string,
  inputHash: string
): Promise<GenerateAiArtifactResult> {
  if (input.artifactType === "finding_explainer") {
    const result = await generateObject({
      model,
      schema: aiFindingExplainerSchema,
      prompt: buildPrompt(input),
    })
    const structuredJson = result.object
    return {
      artifactType: input.artifactType,
      title: "AI risk explanation",
      summary: structuredJson.riskSummary,
      contentMarkdown: renderFindingExplainer(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: false,
    }
  }

  if (input.artifactType === "remediation_plan") {
    const result = await generateObject({
      model,
      schema: aiRemediationPlanSchema,
      prompt: buildPrompt(input),
    })
    const structuredJson = result.object
    return {
      artifactType: input.artifactType,
      title: "AI remediation plan",
      summary: structuredJson.likelyRisk,
      contentMarkdown: renderRemediationPlan(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: false,
    }
  }

  if (input.artifactType === "assisted_remediation") {
    const result = await generateObject({
      model,
      schema: assistedRemediationSchema,
      prompt: buildPrompt(input),
    })
    const structuredJson = result.object
    return {
      artifactType: input.artifactType,
      title: "Guided remediation",
      summary: structuredJson.riskSummary,
      contentMarkdown: renderAssistedRemediation(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: false,
    }
  }

  if (input.artifactType === "pr_review_summary") {
    const result = await generateObject({
      model,
      schema: aiPrReviewSummarySchema,
      prompt: buildPrompt(input),
    })
    const structuredJson = result.object
    return {
      artifactType: input.artifactType,
      title: "AI PR workflow review",
      summary: structuredJson.summary,
      contentMarkdown: renderPrReviewSummary(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: false,
    }
  }

  if (input.artifactType === "weekly_digest_summary") {
    const result = await generateObject({
      model,
      schema: aiWeeklyDigestSummarySchema,
      prompt: buildPrompt(input),
    })
    const structuredJson = result.object
    return {
      artifactType: input.artifactType,
      title: "AI weekly priorities",
      summary: structuredJson.executiveSummary,
      contentMarkdown: renderWeeklyDigestSummary(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: false,
    }
  }

  const result = await generateObject({
    model,
    schema: aiPolicyRecommendationSchema,
    prompt: buildPrompt(input),
  })
  const structuredJson = result.object
  return {
    artifactType: input.artifactType,
    title: "AI policy recommendation",
    summary: structuredJson.summary,
    contentMarkdown: renderPolicyRecommendation(structuredJson),
    structuredJson,
    model,
    inputHash,
    usedFallback: false,
  }
}

function buildPrompt(input: GenerateAiArtifactInput): string {
  return [
    "You are ActionPin, a GitHub Actions security hardening assistant.",
    "Keep advice advisory, concrete, and reviewable. Do not suggest automatic code mutation.",
    "Use concise language for small engineering teams.",
    `Input JSON:\n${JSON.stringify(input, null, 2)}`,
  ].join("\n\n")
}

function buildFallbackArtifact(
  input: GenerateAiArtifactInput,
  model: string,
  inputHash: string
): GenerateAiArtifactResult {
  if (input.artifactType === "finding_explainer") {
    const structuredJson = aiFindingExplainerSchema.parse({
      riskSummary: input.finding.summary,
      whyItMatters: input.finding.detailsMarkdown,
      blastRadius: `${input.repositoryFullName} can be affected through ${input.finding.filePath}.`,
      recommendedAction: input.finding.recommendedFix,
      assumptions: ["Generated from deterministic ActionPin finding metadata."],
    })

    return {
      artifactType: input.artifactType,
      title: "AI risk explanation",
      summary: structuredJson.riskSummary,
      contentMarkdown: renderFindingExplainer(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: true,
    }
  }

  if (input.artifactType === "remediation_plan") {
    const structuredJson = aiRemediationPlanSchema.parse({
      likelyRisk: input.finding.summary,
      manualSteps: [input.finding.recommendedFix],
      validationSteps: [
        "Review the workflow diff before merging.",
        "Run the affected GitHub Actions workflow on a test pull request.",
      ],
      confidence: "medium",
      assumptions: ["Generated from deterministic ActionPin finding metadata."],
    })

    return {
      artifactType: input.artifactType,
      title: "AI remediation plan",
      summary: structuredJson.likelyRisk,
      contentMarkdown: renderRemediationPlan(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: true,
    }
  }

  if (input.artifactType === "assisted_remediation") {
    const structuredJson = assistedRemediationSchema.parse({
      fixMode: "assisted",
      confidence: "medium",
      riskSummary: input.finding.summary,
      targetArchitecture: input.finding.recommendedFix,
      steps: [input.finding.recommendedFix],
      validationSteps: [
        "Review the workflow diff before merging.",
        "Run the affected GitHub Actions workflow on a test pull request.",
      ],
      pullRequestTemplate: null,
    })

    return {
      artifactType: input.artifactType,
      title: "Guided remediation",
      summary: structuredJson.riskSummary,
      contentMarkdown: renderAssistedRemediation(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: true,
    }
  }

  if (input.artifactType === "pr_review_summary") {
    const structuredJson = aiPrReviewSummarySchema.parse({
      summary: `${input.changedWorkflowPaths.length} workflow file(s) changed with ${input.findingSummaries.length} ActionPin finding(s).`,
      riskChange: input.findingSummaries.length > 0 ? "higher" : "no_change",
      blockingReason:
        input.conclusion === "failure"
          ? "Blocking policy violations were found."
          : null,
      reviewNotes: input.findingSummaries.map((finding) => finding.summary),
      recommendedNextSteps:
        input.findingSummaries.length > 0
          ? ["Review the reported workflow findings before merging."]
          : ["No workflow security finding requires action."],
    })

    return {
      artifactType: input.artifactType,
      title: "AI PR workflow review",
      summary: structuredJson.summary,
      contentMarkdown: renderPrReviewSummary(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: true,
    }
  }

  if (input.artifactType === "weekly_digest_summary") {
    const structuredJson = aiWeeklyDigestSummarySchema.parse({
      executiveSummary: `${input.organizationName} has ${input.newFindingsCount} new finding(s), ${input.resolvedFindingsCount} resolved finding(s), and ${input.openFixPrCount} open fix PR(s).`,
      topPriorities: input.topFindings.slice(0, 3).map((finding) => ({
        title: finding.title,
        repository: finding.repository,
        severity: finding.severity,
        reason: finding.summary,
        actionType: finding.autofixSupported ? "quick_win" : "manual_review",
      })),
      quickWins: input.topFindings
        .filter((finding) => finding.autofixSupported)
        .slice(0, 3)
        .map((finding) => finding.title),
      manualReviewItems: input.topFindings
        .filter((finding) => !finding.autofixSupported)
        .slice(0, 3)
        .map((finding) => finding.title),
      regressions: [],
    })

    return {
      artifactType: input.artifactType,
      title: "AI weekly priorities",
      summary: structuredJson.executiveSummary,
      contentMarkdown: renderWeeklyDigestSummary(structuredJson),
      structuredJson,
      model,
      inputHash,
      usedFallback: true,
    }
  }

  const structuredJson = aiPolicyRecommendationSchema.parse({
    summary: `Suggested rollout for ${input.organizationName} based on current ActionPin findings.`,
    recommendations: Object.entries(input.findingsByRule).map(
      ([ruleKey, count]) => ({
        ruleKey: ruleKey as RuleKey,
        suggestedSeverity: count > 0 ? "high" : "medium",
        suggestedMode: count > 0 ? "warning" : "advisory",
        rationale:
          count > 0
            ? `${count} open finding(s) make this rule worth active rollout.`
            : "No open findings currently require stricter enforcement.",
        rolloutNote:
          "Start advisory or warning, then move to blocking after the team confirms the signal quality.",
      })
    ),
  })

  return {
    artifactType: input.artifactType,
    title: "AI policy recommendation",
    summary: structuredJson.summary,
    contentMarkdown: renderPolicyRecommendation(structuredJson),
    structuredJson,
    model,
    inputHash,
    usedFallback: true,
  }
}

function renderFindingExplainer(
  input: z.infer<typeof aiFindingExplainerSchema>
) {
  return [
    `**Risk**\n${input.riskSummary}`,
    `**Why this matters**\n${input.whyItMatters}`,
    `**Blast radius**\n${input.blastRadius}`,
    `**Recommended action**\n${input.recommendedAction}`,
    renderList("Assumptions", input.assumptions),
  ]
    .filter(Boolean)
    .join("\n\n")
}

function renderRemediationPlan(input: z.infer<typeof aiRemediationPlanSchema>) {
  return [
    `**Likely risk**\n${input.likelyRisk}`,
    renderList("Manual steps", input.manualSteps),
    renderList("Validation", input.validationSteps),
    `**Confidence**\n${input.confidence}`,
    renderList("Assumptions", input.assumptions),
  ]
    .filter(Boolean)
    .join("\n\n")
}

function renderAssistedRemediation(
  input: z.infer<typeof assistedRemediationSchema>
) {
  return [
    `**Risk**\n${input.riskSummary}`,
    `**Target architecture**\n${input.targetArchitecture}`,
    renderList("Steps", input.steps),
    renderList("Validation", input.validationSteps),
    `**Confidence**\n${input.confidence}`,
    input.pullRequestTemplate
      ? `**PR template**\n${input.pullRequestTemplate}`
      : null,
  ]
    .filter(Boolean)
    .join("\n\n")
}

function renderPrReviewSummary(input: z.infer<typeof aiPrReviewSummarySchema>) {
  return [
    `**Summary**\n${input.summary}`,
    `**Risk change**\n${input.riskChange}`,
    input.blockingReason
      ? `**Blocking reason**\n${input.blockingReason}`
      : null,
    renderList("Review notes", input.reviewNotes),
    renderList("Next steps", input.recommendedNextSteps),
  ]
    .filter(Boolean)
    .join("\n\n")
}

function renderWeeklyDigestSummary(
  input: z.infer<typeof aiWeeklyDigestSummarySchema>
) {
  return [
    `**Summary**\n${input.executiveSummary}`,
    renderList(
      "Top priorities",
      input.topPriorities.map(
        (priority) =>
          `${priority.repository}: ${priority.title} - ${priority.reason}`
      )
    ),
    renderList("Quick wins", input.quickWins),
    renderList("Manual review", input.manualReviewItems),
    renderList("Regressions", input.regressions),
  ]
    .filter(Boolean)
    .join("\n\n")
}

function renderPolicyRecommendation(
  input: z.infer<typeof aiPolicyRecommendationSchema>
) {
  return [
    `**Summary**\n${input.summary}`,
    renderList(
      "Recommendations",
      input.recommendations.map(
        (recommendation) =>
          `${recommendation.ruleKey}: ${recommendation.suggestedSeverity} / ${recommendation.suggestedMode}. ${recommendation.rationale} ${recommendation.rolloutNote}`
      )
    ),
  ].join("\n\n")
}

function renderList(title: string, items: string[]) {
  if (items.length === 0) {
    return null
  }

  return [`**${title}**`, ...items.map((item) => `- ${item}`)].join("\n")
}

function selectModel(
  input: GenerateAiArtifactInput,
  config: AiGenerationConfig
) {
  if (input.model) {
    return input.model
  }

  if (
    input.artifactType === "pr_review_summary" ||
    input.artifactType === "weekly_digest_summary"
  ) {
    return (
      config.fastModel ??
      process.env.ACTIONPIN_AI_MODEL_FAST ??
      defaultFastModel
    )
  }

  return (
    config.generalModel ??
    process.env.ACTIONPIN_AI_MODEL_GENERAL ??
    defaultGeneralModel
  )
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJson)
  }

  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce<Record<string, unknown>>((sorted, key) => {
        sorted[key] = sortJson((value as Record<string, unknown>)[key])
        return sorted
      }, {})
  }

  return value
}

function requiredValue<T>(value: T | null | undefined, name: string): T {
  if (value === null || value === undefined || value === "") {
    throw new Error(`Missing required AI source key value: ${name}`)
  }

  return value
}
