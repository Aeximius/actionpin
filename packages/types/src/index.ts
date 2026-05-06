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
  actorType: string
  repositoryName: string | null
  message: string
  createdAt: string
}
