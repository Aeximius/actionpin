import { z } from "zod"

export const severitySchema = z.enum(["low", "medium", "high", "critical"])
export const findingStatusSchema = z.enum([
  "open",
  "fixed",
  "muted",
  "obsolete",
])
export const billingPlanSchema = z.enum([
  "free",
  "starter",
  "team",
  "enterprise",
])
export const billingStatusSchema = z.enum([
  "none",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "inactive",
])
export const policyModeSchema = z.enum(["advisory", "warning", "blocking"])
export const fixModeSchema = z.enum(["deterministic", "assisted", "manual"])
export const fixConfidenceSchema = z.enum(["high", "medium", "low"])
export const aiArtifactTypeSchema = z.enum([
  "finding_explainer",
  "remediation_plan",
  "assisted_remediation",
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
export type FixMode = z.infer<typeof fixModeSchema>
export type FixConfidence = z.infer<typeof fixConfidenceSchema>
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
  fixMode: FixMode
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
  fixMode: FixMode
  recommendedFix: string
  semanticLocation: string
}

export interface AppliedRemediation {
  fingerprint: string
  ruleKey: RuleKey
  filePath: string
  fixMode: "deterministic"
  confidence: FixConfidence
  assumption: string
}

export interface SkippedRemediation {
  fingerprint: string
  ruleKey: RuleKey
  filePath: string
  reason:
    | "unresolved_action_ref"
    | "unsupported_fix_mode"
    | "ambiguous_permissions"
    | "finding_not_present"
}

export interface ApplySupportedFixesResult {
  changed: boolean
  content: string
  confidence: FixConfidence | null
  appliedFindingFingerprints: string[]
  applied: AppliedRemediation[]
  skipped: SkippedRemediation[]
  assumptions: string[]
  filesChanged: string[]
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
  rules: z.record(
    ruleKeySchema,
    z.object({
      enabled: z.boolean(),
      severity: severitySchema,
      mode: policyModeSchema,
      autofixEnabled: z.boolean(),
    })
  ) as z.ZodType<OrgPolicyRules>,
  digestRecipients: z.array(z.string().email()),
})

export const repoPolicyOverrideSchema: z.ZodType<RepoPolicyOverride> = z.object(
  {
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
  }
)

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

export const assistedRemediationSchema = z.object({
  fixMode: z.literal("assisted"),
  confidence: fixConfidenceSchema,
  riskSummary: z.string().min(1),
  targetArchitecture: z.string().min(1),
  steps: z.array(z.string().min(1)).min(1),
  validationSteps: z.array(z.string().min(1)).min(1),
  pullRequestTemplate: z.string().min(1).nullable(),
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
  topPriorities: z.array(
    z.object({
      title: z.string().min(1),
      repository: z.string().min(1),
      severity: severitySchema,
      reason: z.string().min(1),
      actionType: z.enum(["quick_win", "manual_review", "regression"]),
    })
  ),
  quickWins: z.array(z.string()),
  manualReviewItems: z.array(z.string()),
  regressions: z.array(z.string()),
})

export const aiPolicyRecommendationSchema = z.object({
  summary: z.string().min(1),
  recommendations: z.array(
    z.object({
      ruleKey: ruleKeySchema,
      suggestedSeverity: severitySchema,
      suggestedMode: policyModeSchema,
      rationale: z.string().min(1),
      rolloutNote: z.string().min(1),
    })
  ),
})

export type AiFindingExplainer = z.infer<typeof aiFindingExplainerSchema>
export type AiRemediationPlan = z.infer<typeof aiRemediationPlanSchema>
export type AssistedRemediation = z.infer<typeof assistedRemediationSchema>
export type AiPrReviewSummary = z.infer<typeof aiPrReviewSummarySchema>
export type AiWeeklyDigestSummary = z.infer<typeof aiWeeklyDigestSummarySchema>
export type AiPolicyRecommendation = z.infer<
  typeof aiPolicyRecommendationSchema
>

export interface AiArtifactView {
  status: AiArtifactStatus | "unavailable"
  summary: string | null
  contentMarkdown: string | null
  availabilityReason: AiAvailabilityReason
  generatedAt: string | null
}

export type PlanLimits = {
  publicRepoLimit: number | null
  privateRepoLimit: number | null
  aiEnabled: boolean
  fixPrEnabled: boolean
  prGuardrailsEnabled: boolean
}

export type RepositoryPlanUsage = {
  publicRepoCount: number
  privateRepoCount: number
}

export type RepositoryPlanEligibility = {
  allowed: boolean
  reason:
    | "allowed"
    | "paid_plan_required"
    | "public_repo_limit_exceeded"
    | "private_repo_limit_exceeded"
}

export type PlanRepositorySelection<TRepository> = {
  eligibleRepositories: TRepository[]
  ineligibleRepositories: Array<{
    repository: TRepository
    reason: Exclude<RepositoryPlanEligibility["reason"], "allowed">
  }>
  usage: RepositoryPlanUsage
}

export const planLimits = {
  free: {
    publicRepoLimit: 1,
    privateRepoLimit: 0,
    aiEnabled: false,
    fixPrEnabled: false,
    prGuardrailsEnabled: false,
  },
  starter: {
    publicRepoLimit: null,
    privateRepoLimit: 3,
    aiEnabled: true,
    fixPrEnabled: true,
    prGuardrailsEnabled: true,
  },
  team: {
    publicRepoLimit: null,
    privateRepoLimit: 10,
    aiEnabled: true,
    fixPrEnabled: true,
    prGuardrailsEnabled: true,
  },
  enterprise: {
    publicRepoLimit: null,
    privateRepoLimit: null,
    aiEnabled: true,
    fixPrEnabled: true,
    prGuardrailsEnabled: true,
  },
} satisfies Record<BillingPlan, PlanLimits>

export function hasPaidPlanAccess({
  plan,
  billingStatus,
}: {
  plan: BillingPlan
  billingStatus: BillingStatus
}) {
  if (plan === "free") {
    return false
  }

  return ["active", "trialing"].includes(billingStatus)
}

export function evaluateRepositoryPlanEligibility({
  plan,
  billingStatus,
  isPrivate,
  usage,
}: {
  plan: BillingPlan
  billingStatus: BillingStatus
  isPrivate: boolean
  usage: RepositoryPlanUsage
}): RepositoryPlanEligibility {
  const effectivePlan =
    plan !== "free" && !hasPaidPlanAccess({ plan, billingStatus })
      ? "free"
      : plan
  const limits = planLimits[effectivePlan]

  if (isPrivate && !hasPaidPlanAccess({ plan, billingStatus })) {
    return { allowed: false, reason: "paid_plan_required" }
  }

  if (
    isPrivate &&
    limits.privateRepoLimit !== null &&
    usage.privateRepoCount > limits.privateRepoLimit
  ) {
    return { allowed: false, reason: "private_repo_limit_exceeded" }
  }

  if (
    !isPrivate &&
    limits.publicRepoLimit !== null &&
    usage.publicRepoCount > limits.publicRepoLimit
  ) {
    return { allowed: false, reason: "public_repo_limit_exceeded" }
  }

  return { allowed: true, reason: "allowed" }
}

export function selectPlanEligibleRepositories<
  TRepository extends { isPrivate: boolean },
>({
  plan,
  billingStatus,
  repositories,
}: {
  plan: BillingPlan
  billingStatus: BillingStatus
  repositories: TRepository[]
}): PlanRepositorySelection<TRepository> {
  const usage: RepositoryPlanUsage = {
    publicRepoCount: 0,
    privateRepoCount: 0,
  }
  const eligibleRepositories: TRepository[] = []
  const ineligibleRepositories: PlanRepositorySelection<TRepository>["ineligibleRepositories"] =
    []

  for (const repository of repositories) {
    const nextUsage = {
      publicRepoCount: usage.publicRepoCount + (repository.isPrivate ? 0 : 1),
      privateRepoCount: usage.privateRepoCount + (repository.isPrivate ? 1 : 0),
    }
    const eligibility = evaluateRepositoryPlanEligibility({
      plan,
      billingStatus,
      isPrivate: repository.isPrivate,
      usage: nextUsage,
    })

    if (eligibility.allowed) {
      usage.publicRepoCount = nextUsage.publicRepoCount
      usage.privateRepoCount = nextUsage.privateRepoCount
      eligibleRepositories.push(repository)
    } else {
      ineligibleRepositories.push({
        repository,
        reason: eligibility.reason as Exclude<
          RepositoryPlanEligibility["reason"],
          "allowed"
        >,
      })
    }
  }

  return {
    eligibleRepositories,
    ineligibleRepositories,
    usage,
  }
}

export function isFeatureEnabledForPlan({
  plan,
  billingStatus,
  feature,
}: {
  plan: BillingPlan
  billingStatus: BillingStatus
  feature: keyof Pick<
    PlanLimits,
    "aiEnabled" | "fixPrEnabled" | "prGuardrailsEnabled"
  >
}) {
  const limits = planLimits[plan]

  if (!limits[feature]) {
    return false
  }

  if (plan === "free") {
    return true
  }

  return hasPaidPlanAccess({ plan, billingStatus })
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
  scanStatus: "queued" | "running" | "succeeded" | "failed" | "skipped"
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
