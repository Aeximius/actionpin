import { z } from "zod"

export const severitySchema = z.enum(["low", "medium", "high", "critical"])
export const findingStatusSchema = z.enum(["open", "fixed", "muted", "obsolete"])
export const billingPlanSchema = z.enum(["free", "starter", "team"])
export const billingStatusSchema = z.enum([
  "none",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "inactive",
])
export const policyModeSchema = z.enum(["advisory", "warning", "blocking"])
export const aiArtifactTypeSchema = z.enum([
  "finding_explainer",
  "remediation_plan",
  "pr_review_summary",
  "weekly_digest_summary",
  "policy_recommendation",
])
export const aiArtifactStatusSchema = z.enum([
  "pending",
  "ready",
  "failed",
  "stale",
])
export const aiAvailabilityReasonSchema = z.enum([
  "available",
  "paid_plan_required",
  "private_repo_opt_in_required",
  "ai_disabled",
])

export const mvpRuleKeys = [
  "unpinned-third-party-action",
  "overbroad-permissions",
  "risky-pull-request-target",
  "long-lived-cloud-credentials",
  "unsafe-shell-interpolation",
  "untrusted-actions-in-privileged-jobs",
  "missing-explicit-permissions",
  "privileged-secret-exposure",
] as const

export const ruleKeySchema = z.enum(mvpRuleKeys)

export type Severity = z.infer<typeof severitySchema>
export type FindingStatus = z.infer<typeof findingStatusSchema>
export type BillingPlan = z.infer<typeof billingPlanSchema>
export type BillingStatus = z.infer<typeof billingStatusSchema>
export type PolicyMode = z.infer<typeof policyModeSchema>
export type RuleKey = z.infer<typeof ruleKeySchema>
export type AiArtifactType = z.infer<typeof aiArtifactTypeSchema>
export type AiArtifactStatus = z.infer<typeof aiArtifactStatusSchema>
export type AiAvailabilityReason = z.infer<typeof aiAvailabilityReasonSchema>

export interface RuleDefinition {
  ruleKey: RuleKey
  title: string
  severity: Severity
  description: string
  whyItMatters: string
  detectionLogic: string
  autofixSupported: boolean
  recommendedFix: string
  references: string[]
}

export interface WorkflowFinding {
  ruleKey: RuleKey
  title: string
  severity: Severity
  status: FindingStatus
  fingerprint: string
  summary: string
  detailsMarkdown: string
  filePath: string
  lineStart: number | null
  lineEnd: number | null
  offendingSnippet: string | null
  autofixSupported: boolean
  recommendedFix: string
  semanticLocation: string
}

export interface RulePolicy {
  enabled: boolean
  severity: Severity
  mode: PolicyMode
  autofixEnabled: boolean
}

export type OrgPolicyRules = Record<RuleKey, RulePolicy>

export interface OrgPolicy {
  rules: OrgPolicyRules
  digestRecipients: string[]
}

export interface RepoPolicyOverride {
  rules: Partial<Record<RuleKey, Partial<RulePolicy>>>
  mutedFingerprints: string[]
  mutedWorkflowPaths: string[]
}

export const defaultOrgPolicy: OrgPolicy = {
  rules: {
    "unpinned-third-party-action": {
      enabled: true,
      severity: "high",
      mode: "warning",
      autofixEnabled: true,
    },
    "overbroad-permissions": {
      enabled: true,
      severity: "high",
      mode: "warning",
      autofixEnabled: true,
    },
    "risky-pull-request-target": {
      enabled: true,
      severity: "high",
      mode: "warning",
      autofixEnabled: false,
    },
    "long-lived-cloud-credentials": {
      enabled: true,
      severity: "high",
      mode: "advisory",
      autofixEnabled: false,
    },
    "unsafe-shell-interpolation": {
      enabled: true,
      severity: "medium",
      mode: "advisory",
      autofixEnabled: false,
    },
    "untrusted-actions-in-privileged-jobs": {
      enabled: true,
      severity: "critical",
      mode: "blocking",
      autofixEnabled: false,
    },
    "missing-explicit-permissions": {
      enabled: true,
      severity: "medium",
      mode: "advisory",
      autofixEnabled: true,
    },
    "privileged-secret-exposure": {
      enabled: true,
      severity: "critical",
      mode: "blocking",
      autofixEnabled: false,
    },
  },
  digestRecipients: [],
}

export function resolveRulePolicy({
  orgPolicy,
  repoOverride,
  ruleKey,
}: {
  orgPolicy: OrgPolicy
  repoOverride?: RepoPolicyOverride
  ruleKey: RuleKey
}): RulePolicy {
  const orgRule = orgPolicy.rules[ruleKey]
  const repoRule = repoOverride?.rules[ruleKey]

  return {
    enabled: repoRule?.enabled ?? orgRule.enabled,
    severity: repoRule?.severity ?? orgRule.severity,
    mode: repoRule?.mode ?? orgRule.mode,
    autofixEnabled: repoRule?.autofixEnabled ?? orgRule.autofixEnabled,
  }
}

export const orgPolicySchema: z.ZodType<OrgPolicy> = z.object({
  rules: z.record(ruleKeySchema, z.object({
    enabled: z.boolean(),
    severity: severitySchema,
    mode: policyModeSchema,
    autofixEnabled: z.boolean(),
  })) as z.ZodType<OrgPolicyRules>,
  digestRecipients: z.array(z.string().email()),
})

export const repoPolicyOverrideSchema: z.ZodType<RepoPolicyOverride> = z.object({
  rules: z.record(
    ruleKeySchema,
    z.object({
      enabled: z.boolean().optional(),
      severity: severitySchema.optional(),
      mode: policyModeSchema.optional(),
      autofixEnabled: z.boolean().optional(),
    })
  ) as z.ZodType<Partial<Record<RuleKey, Partial<RulePolicy>>>>,
  mutedFingerprints: z.array(z.string()),
  mutedWorkflowPaths: z.array(z.string()),
})

export const aiFindingExplainerSchema = z.object({
  riskSummary: z.string().min(1),
  whyItMatters: z.string().min(1),
  blastRadius: z.string().min(1),
  recommendedAction: z.string().min(1),
  assumptions: z.array(z.string()),
})

export const aiRemediationPlanSchema = z.object({
  likelyRisk: z.string().min(1),
  manualSteps: z.array(z.string()).min(1),
  validationSteps: z.array(z.string()).min(1),
  confidence: z.enum(["low", "medium", "high"]),
  assumptions: z.array(z.string()),
})

export const aiPrReviewSummarySchema = z.object({
  summary: z.string().min(1),
  riskChange: z.enum(["lower", "no_change", "higher", "unknown"]),
  blockingReason: z.string().nullable(),
  reviewNotes: z.array(z.string()),
  recommendedNextSteps: z.array(z.string()),
})

export const aiWeeklyDigestSummarySchema = z.object({
  executiveSummary: z.string().min(1),
  topPriorities: z.array(z.object({
    title: z.string().min(1),
    repository: z.string().min(1),
    severity: severitySchema,
    reason: z.string().min(1),
    actionType: z.enum(["quick_win", "manual_review", "regression"]),
  })),
  quickWins: z.array(z.string()),
  manualReviewItems: z.array(z.string()),
  regressions: z.array(z.string()),
})

export const aiPolicyRecommendationSchema = z.object({
  summary: z.string().min(1),
  recommendations: z.array(z.object({
    ruleKey: ruleKeySchema,
    suggestedSeverity: severitySchema,
    suggestedMode: policyModeSchema,
    rationale: z.string().min(1),
    rolloutNote: z.string().min(1),
  })),
})

export type AiFindingExplainer = z.infer<typeof aiFindingExplainerSchema>
export type AiRemediationPlan = z.infer<typeof aiRemediationPlanSchema>
export type AiPrReviewSummary = z.infer<typeof aiPrReviewSummarySchema>
export type AiWeeklyDigestSummary = z.infer<typeof aiWeeklyDigestSummarySchema>
export type AiPolicyRecommendation = z.infer<typeof aiPolicyRecommendationSchema>

export interface AiArtifactView {
  status: AiArtifactStatus | "unavailable"
  summary: string | null
  contentMarkdown: string | null
  availabilityReason: AiAvailabilityReason
  generatedAt: string | null
}

export interface AiAvailability {
  enabled: boolean
  reason: AiAvailabilityReason
}

export interface OrganizationAiSettings {
  aiPrivateRepoOptIn: boolean
  availability: AiAvailability
}

export interface DashboardOrgSummary {
  id: string
  githubLogin: string
  displayName: string
  plan: BillingPlan
  billingStatus: BillingStatus
  riskScore: number
  repoCount: number
  privateRepoCount: number
  findingsBySeverity: Record<Severity, number>
  newFindingsThisWeek: number
  openFixPrCount: number
}

export interface RepositorySummary {
  id: string
  fullName: string
  defaultBranch: string
  isPrivate: boolean
  isArchived: boolean
  riskScore: number
  workflowCount: number
  openFindings: number
  scanStatus: "queued" | "running" | "succeeded" | "failed"
  lastScannedAt: string | null
}

export interface ActivityLogEntry {
  id: string
  eventType: string
  eventLabel: string
  actorType: string
  repositoryName: string | null
  message: string
  createdAt: string
}
