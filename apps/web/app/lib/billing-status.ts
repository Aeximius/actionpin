import type { BillingStatus } from "@workspace/types"

type BillingStatusTone = "positive" | "neutral" | "attention"

type BillingStatusMeta = {
  badgeLabel: string
  description: string
  headline: string
  tone: BillingStatusTone
}

const BILLING_STATUS_META: Record<BillingStatus, BillingStatusMeta> = {
  active: {
    badgeLabel: "Active",
    description: "Your paid subscription is active and billing is in good standing.",
    headline: "Subscription active",
    tone: "positive",
  },
  canceled: {
    badgeLabel: "Canceled",
    description: "This workspace no longer has an active paid subscription.",
    headline: "Subscription canceled",
    tone: "neutral",
  },
  inactive: {
    badgeLabel: "Inactive",
    description: "Billing is inactive for this workspace right now.",
    headline: "Billing inactive",
    tone: "neutral",
  },
  none: {
    badgeLabel: "No subscription",
    description: "This workspace is currently on the free plan with no paid subscription.",
    headline: "No active subscription",
    tone: "neutral",
  },
  past_due: {
    badgeLabel: "Payment due",
    description: "There is an issue with the latest payment and billing needs attention.",
    headline: "Payment required",
    tone: "attention",
  },
  trialing: {
    badgeLabel: "Trial",
    description: "Your trial is active and paid-plan features are currently available.",
    headline: "Trial active",
    tone: "positive",
  },
}

export function getBillingStatusMeta(status: BillingStatus) {
  return BILLING_STATUS_META[status]
}

export function formatBillingStatus(status: BillingStatus) {
  return getBillingStatusMeta(status).badgeLabel
}
