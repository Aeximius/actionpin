export type PricingInterval = "monthly" | "annual"
export type PricingPlanId = "free" | "starter" | "scale" | "enterprise"

export type PricingPlan = {
  id: PricingPlanId
  name: string
  label: string
  description: string
  squareCount: 1 | 2 | 3 | 4
  features: string[]
  isDecoy?: boolean
  isBestValue?: boolean
  contactHref?: string
  prices: Record<
    PricingInterval,
    {
      amountCents: number | null
      displayAmount: string
      checkoutHref: string
      periodLabel: string
      note: string
    }
  >
}

type PlanEnvConfig = {
  monthlyAmountCents?: string
  annualAmountCents?: string
}

export function getPricingPlans(): PricingPlan[] {
  return [
    {
      id: "free",
      name: "Scout",
      label: "Starter Plan",
      description:
        "Baseline workflow checks for one repository while you evaluate ActionPin.",
      squareCount: 1,
      features: [
        "1 private repository",
        "Weekly workflow scan",
        "Core GitHub Actions policy checks",
        "Findings dashboard",
      ],
      prices: buildPlanPrices("free", {
        monthlyAmountCents: "ACTIONPIN_FREE_MONTHLY_AMOUNT_CENTS",
        annualAmountCents: "ACTIONPIN_FREE_ANNUAL_AMOUNT_CENTS",
      }),
    },
    {
      id: "starter",
      name: "Team",
      label: "Popular Plan",
      description:
        "A solid team plan, priced to make Scale the better long-term value.",
      squareCount: 2,
      isDecoy: true,
      features: [
        "5 private repositories",
        "Daily workflow scans",
        "Pull request guardrails",
        "Email support",
      ],
      prices: buildPlanPrices("starter", {
        monthlyAmountCents: "ACTIONPIN_STARTER_MONTHLY_AMOUNT_CENTS",
        annualAmountCents: "ACTIONPIN_STARTER_ANNUAL_AMOUNT_CENTS",
      }),
    },
    {
      id: "scale",
      name: "Scale",
      label: "Best Value",
      description:
        "More repositories, AI remediation, and priority support for growing engineering teams.",
      squareCount: 3,
      isBestValue: true,
      features: [
        "25 private repositories",
        "Continuous scans after workflow changes",
        "AI remediation plans",
        "Reviewable fix PRs",
        "Priority support",
      ],
      prices: buildPlanPrices("scale", {
        monthlyAmountCents: "ACTIONPIN_SCALE_MONTHLY_AMOUNT_CENTS",
        annualAmountCents: "ACTIONPIN_SCALE_ANNUAL_AMOUNT_CENTS",
      }),
    },
    {
      id: "enterprise",
      name: "Enterprise",
      label: "Company Plan",
      description:
        "Custom governance, dedicated onboarding, and security review support.",
      squareCount: 4,
      contactHref: "mailto:sales@actionpin.dev",
      features: [
        "Custom repository limits",
        "Dedicated account support",
        "Security and compliance review",
        "Custom policy rollout",
        "Procurement-ready billing",
      ],
      prices: buildPlanPrices("enterprise", {
        monthlyAmountCents: "ACTIONPIN_ENTERPRISE_MONTHLY_AMOUNT_CENTS",
        annualAmountCents: "ACTIONPIN_ENTERPRISE_ANNUAL_AMOUNT_CENTS",
      }),
    },
  ]
}

function buildPlanPrices(
  planId: PricingPlanId,
  envConfig: PlanEnvConfig
): PricingPlan["prices"] {
  const fallbackAmounts = getFallbackAmounts(planId)
  const monthlyAmountCents = getEnvAmount(
    envConfig.monthlyAmountCents,
    fallbackAmounts.monthly
  )
  const annualAmountCents = getEnvAmount(
    envConfig.annualAmountCents,
    fallbackAmounts.annual
  )

  return {
    monthly: {
      amountCents: monthlyAmountCents,
      displayAmount: formatAmount(monthlyAmountCents),
      checkoutHref: buildCheckoutHref(planId, "monthly"),
      periodLabel: "/ month",
      note:
        planId === "enterprise" ? "Custom terms" : "Pause or cancel anytime.",
    },
    annual: {
      amountCents: annualAmountCents,
      displayAmount: formatAmount(annualAmountCents),
      checkoutHref: buildCheckoutHref(planId, "annual"),
      periodLabel: "/ month",
      note:
        planId === "enterprise"
          ? "Custom terms"
          : buildAnnualBillingNote(annualAmountCents),
    },
  }
}

export function getPricingPlan(planId: string | null) {
  return getPricingPlans().find((plan) => plan.id === planId) ?? null
}

export function isPricingInterval(
  interval: string | null
): interval is PricingInterval {
  return interval === "monthly" || interval === "annual"
}

export function getPlanStripePriceId(
  planId: PricingPlanId,
  interval: PricingInterval
) {
  const envName = getPlanStripePriceEnvName(planId, interval)

  return envName ? process.env[envName] : undefined
}

function getFallbackAmounts(planId: PricingPlanId) {
  const fallbackAmounts = {
    free: { monthly: 0, annual: 0 },
    starter: { monthly: 4900, annual: 4400 },
    scale: { monthly: 14900, annual: 13400 },
    enterprise: { monthly: null, annual: null },
  } satisfies Record<PricingPlanId, Record<PricingInterval, number | null>>

  return fallbackAmounts[planId]
}

function getEnvAmount(
  envName: string | undefined,
  fallbackAmount: number | null
) {
  if (!envName) {
    return fallbackAmount
  }

  const value = process.env[envName]
  if (!value) {
    return fallbackAmount
  }

  const parsedValue = Number(value)
  if (!Number.isFinite(parsedValue) || parsedValue < 0) {
    return fallbackAmount
  }

  return Math.round(parsedValue)
}

function formatAmount(amountCents: number | null) {
  if (amountCents === null) {
    return "Custom"
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: getPricingCurrency(),
    maximumFractionDigits: amountCents % 100 === 0 ? 0 : 2,
  }).format(amountCents / 100)
}

function buildAnnualBillingNote(amountCents: number | null) {
  if (amountCents === null) {
    return "Custom terms"
  }

  return `${formatAmount(amountCents * 12)} billed yearly.`
}

function buildCheckoutHref(planId: PricingPlanId, interval: PricingInterval) {
  const params = new URLSearchParams({
    plan: planId,
    interval,
  })

  return `/api/billing/checkout?${params.toString()}`
}

function getPlanStripePriceEnvName(
  planId: PricingPlanId,
  interval: PricingInterval
) {
  const envNames = {
    free: {
      monthly: "STRIPE_FREE_MONTHLY_PRICE_ID",
      annual: "STRIPE_FREE_ANNUAL_PRICE_ID",
    },
    starter: {
      monthly: "STRIPE_STARTER_MONTHLY_PRICE_ID",
      annual: "STRIPE_STARTER_ANNUAL_PRICE_ID",
    },
    scale: {
      monthly: "STRIPE_SCALE_MONTHLY_PRICE_ID",
      annual: "STRIPE_SCALE_ANNUAL_PRICE_ID",
    },
    enterprise: {
      monthly: "STRIPE_ENTERPRISE_MONTHLY_PRICE_ID",
      annual: "STRIPE_ENTERPRISE_ANNUAL_PRICE_ID",
    },
  } satisfies Record<PricingPlanId, Record<PricingInterval, string>>

  return envNames[planId][interval]
}

function getPricingCurrency() {
  const configuredCurrency = process.env.ACTIONPIN_PRICING_CURRENCY ?? "USD"

  try {
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: configuredCurrency,
    }).format(1)
    return configuredCurrency
  } catch {
    return "USD"
  }
}
