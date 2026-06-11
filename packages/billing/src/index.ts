import Stripe from "stripe"
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components"
import { render } from "@react-email/render"
import React, { type CSSProperties } from "react"

import { type BillingPlan, type BillingStatus } from "@workspace/types"

export type BillingEmailEventType =
  | "purchase_confirmation"
  | "cancellation_confirmation"

export type BillingEmailDetails = {
  actionUrl: string
  amountLabel: string | null
  currentPeriodEnd: Date
  intervalLabel: string | null
  organizationName: string
  planLabel: string
}

type BillingEmailContent = {
  html: string
  subject: string
  text: string
}

export async function renderBillingEmailContent({
  details,
  eventType,
}: {
  details: BillingEmailDetails
  eventType: BillingEmailEventType
}): Promise<BillingEmailContent> {
  const subject = getBillingEmailSubject(eventType, details.planLabel)
  const element = React.createElement(BillingEmail, {
    details,
    eventType,
    subject,
  })
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ])

  return { html, subject, text }
}

export function formatBillingPlanLabel(plan: string) {
  return `${plan[0]?.toUpperCase() ?? ""}${plan.slice(1)}`
}

type StripePlan = Exclude<BillingPlan, "free">

const stripePriceEnvNames = {
  starter: [
    "STRIPE_STARTER_MONTHLY_PRICE_ID",
    "STRIPE_STARTER_ANNUAL_PRICE_ID",
  ],
  team: [
    "STRIPE_TEAM_MONTHLY_PRICE_ID",
    "STRIPE_TEAM_ANNUAL_PRICE_ID",
    "STRIPE_SCALE_MONTHLY_PRICE_ID",
    "STRIPE_SCALE_ANNUAL_PRICE_ID",
  ],
  enterprise: [
    "STRIPE_ENTERPRISE_MONTHLY_PRICE_ID",
    "STRIPE_ENTERPRISE_ANNUAL_PRICE_ID",
  ],
} satisfies Record<StripePlan, string[]>

const stripeProductEnvNames = {
  starter: ["STRIPE_STARTER_PRODUCT_ID"],
  team: ["STRIPE_TEAM_PRODUCT_ID", "STRIPE_SCALE_PRODUCT_ID"],
  enterprise: ["STRIPE_ENTERPRISE_PRODUCT_ID"],
} satisfies Record<StripePlan, string[]>

export type CanonicalSubscriptionInput = {
  createdAt: Date
  currentPeriodEnd: Date
  lastStripeEventCreatedAt: Date | null
  plan: BillingPlan
  status: BillingStatus
}

export type StripeSubscriptionSyncInput = {
  cancelAt: Date | null
  cancelAtPeriodEnd: boolean
  currentPeriodEnd: Date
  organizationId: string
  plan: BillingPlan
  status: BillingStatus
  stripeCustomerId: string
  stripePriceId: string | null
  stripeProductId: string | null
  stripeSubscriptionId: string
}

export class StripeSubscriptionSyncError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "StripeSubscriptionSyncError"
  }
}

export function readStripeId(value: string | { id: string } | null) {
  if (!value) {
    return null
  }

  return typeof value === "string" ? value : value.id
}

export function mapStripeSubscriptionStatus(
  status: Stripe.Subscription.Status
): BillingStatus {
  if (status === "active") {
    return "active"
  }

  if (status === "trialing") {
    return "trialing"
  }

  if (status === "past_due" || status === "unpaid") {
    return "past_due"
  }

  if (status === "canceled") {
    return "canceled"
  }

  return "inactive"
}

export function readCurrentPeriodEnd(subscription: Stripe.Subscription) {
  const currentPeriodEnd =
    subscription.items.data[0]?.current_period_end ??
    subscription.ended_at ??
    subscription.canceled_at ??
    subscription.cancel_at ??
    subscription.trial_end ??
    Math.floor(Date.now() / 1000)

  return new Date(currentPeriodEnd * 1000)
}

export function readSubscriptionPlan(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
): BillingPlan | null {
  const planFromPrice = readPlanFromPrice(subscription, env)

  return planFromPrice
}

export function readSubscriptionPriceId(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
) {
  const plan = readSubscriptionPlan(subscription, env)

  return (
    subscription.items.data.find((item) => {
      return readPlanFromSubscriptionItem(item, env) === plan
    })?.price.id ?? null
  )
}

export function readSubscriptionProductId(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
) {
  const plan = readSubscriptionPlan(subscription, env)

  return (
    subscription.items.data
      .map((item) => ({
        plan: readPlanFromSubscriptionItem(item, env),
        productId: readStripeId(item.price.product),
      }))
      .find((item) => item.plan === plan)?.productId ?? null
  )
}

export function getStripeSubscriptionSyncInput(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv = process.env
): StripeSubscriptionSyncInput | null {
  const organizationId = subscription.metadata.organizationId
  const plan = readSubscriptionPlan(subscription, env)
  const stripeCustomerId = readStripeId(subscription.customer)
  const stripePriceId = readSubscriptionPriceId(subscription, env)
  const stripeProductId = readSubscriptionProductId(subscription, env)
  const hasActionPinMetadata = Boolean(organizationId)

  if (!plan && !hasActionPinMetadata) {
    return null
  }

  if (!organizationId || !isUuid(organizationId)) {
    throw new StripeSubscriptionSyncError(
      "ActionPin Stripe subscription is missing organization metadata"
    )
  }

  if (!plan) {
    throw new StripeSubscriptionSyncError(
      "ActionPin Stripe subscription does not match a configured product or price"
    )
  }

  if (!stripeCustomerId) {
    throw new StripeSubscriptionSyncError(
      "ActionPin Stripe subscription is missing customer information"
    )
  }

  return {
    cancelAt: subscription.cancel_at
      ? new Date(subscription.cancel_at * 1000)
      : null,
    cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
    currentPeriodEnd: readCurrentPeriodEnd(subscription),
    organizationId,
    plan,
    status: mapStripeSubscriptionStatus(subscription.status),
    stripeCustomerId,
    stripePriceId,
    stripeProductId,
    stripeSubscriptionId: subscription.id,
  }
}

export function isStripeEventStale({
  incomingEventCreatedAt,
  lastEventCreatedAt,
}: {
  incomingEventCreatedAt: Date
  lastEventCreatedAt: Date | null
}) {
  return Boolean(
    lastEventCreatedAt &&
    incomingEventCreatedAt.getTime() < lastEventCreatedAt.getTime()
  )
}

export function chooseCanonicalSubscriptionState(
  subscriptions: CanonicalSubscriptionInput[]
): { billingStatus: BillingStatus; plan: BillingPlan } {
  const [canonicalSubscription] = [...subscriptions].sort(
    compareCanonicalSubscriptions
  )

  if (!canonicalSubscription) {
    return {
      billingStatus: "none",
      plan: "free",
    }
  }

  return {
    billingStatus: canonicalSubscription.status,
    plan: canonicalSubscription.plan,
  }
}

function BillingEmail({
  details,
  eventType,
  subject,
}: {
  details: BillingEmailDetails
  eventType: BillingEmailEventType
  subject: string
}) {
  const isPurchase = eventType === "purchase_confirmation"
  const periodEndLabel = formatBillingDate(details.currentPeriodEnd)
  const headline = isPurchase
    ? "Your ActionPin subscription is active"
    : "Your cancellation is scheduled"
  const bodyCopy = isPurchase
    ? `Thanks for subscribing ${details.organizationName} to ActionPin ${details.planLabel}. Your paid workspace access is ready now.`
    : `Your ActionPin ${details.planLabel} subscription for ${details.organizationName} is scheduled to cancel at the end of the current billing period.`
  const ctaLabel = isPurchase ? "Open billing" : "Review billing"

  return React.createElement(
    Html,
    null,
    React.createElement(Head),
    React.createElement(Preview, null, subject),
    React.createElement(
      Body,
      { style: bodyStyle },
      React.createElement(
        Container,
        { style: containerStyle },
        React.createElement(Text, { style: brandStyle }, "ActionPin"),
        React.createElement(Heading, { style: headingStyle }, headline),
        React.createElement(Text, { style: paragraphStyle }, bodyCopy),
        React.createElement(
          Section,
          { style: detailBoxStyle },
          React.createElement(DetailRow, {
            label: "Workspace",
            value: details.organizationName,
          }),
          React.createElement(DetailRow, {
            label: "Plan",
            value: `${details.planLabel} plan`,
          }),
          details.amountLabel
            ? React.createElement(DetailRow, {
                label: "Amount",
                value: details.intervalLabel
                  ? `${details.amountLabel} ${details.intervalLabel}`
                  : details.amountLabel,
              })
            : null,
          React.createElement(DetailRow, {
            label: isPurchase ? "Next billing date" : "Paid access ends",
            value: periodEndLabel,
          })
        ),
        isPurchase
          ? React.createElement(
              Text,
              { style: noteStyle },
              "Your subscription will renew automatically unless it is canceled before the next billing date."
            )
          : React.createElement(
              Text,
              { style: noteStyle },
              `Your workspace keeps paid access until ${periodEndLabel}. No further subscription payments will be collected, and we do not issue refunds for unused time in the current cycle.`
            ),
        React.createElement(
          Button,
          { href: details.actionUrl, style: buttonStyle },
          ctaLabel
        ),
        React.createElement(Hr, { style: hrStyle }),
        React.createElement(
          Text,
          { style: footerStyle },
          "This email was sent because a workspace billing change was made in ActionPin."
        )
      )
    )
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return React.createElement(
    Section,
    { style: detailRowStyle },
    React.createElement(Text, { style: detailLabelStyle }, label),
    React.createElement(Text, { style: detailValueStyle }, value)
  )
}

function getBillingEmailSubject(
  eventType: BillingEmailEventType,
  planLabel: string
) {
  if (eventType === "purchase_confirmation") {
    return `Your ActionPin ${planLabel} subscription is active`
  }

  return "Your ActionPin subscription cancellation is scheduled"
}

function formatBillingDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(value)
}

const bodyStyle: CSSProperties = {
  backgroundColor: "#f5f7f2",
  color: "#20241f",
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  margin: 0,
}

const containerStyle: CSSProperties = {
  backgroundColor: "#ffffff",
  border: "1px solid #dfe5da",
  borderRadius: "8px",
  margin: "32px auto",
  maxWidth: "560px",
  padding: "32px",
}

const brandStyle: CSSProperties = {
  color: "#3f5f2a",
  fontSize: "14px",
  fontWeight: 700,
  letterSpacing: "0",
  margin: "0 0 24px",
}

const headingStyle: CSSProperties = {
  color: "#20241f",
  fontSize: "28px",
  fontWeight: 700,
  letterSpacing: "0",
  lineHeight: "34px",
  margin: "0 0 16px",
}

const paragraphStyle: CSSProperties = {
  color: "#3b4338",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "0 0 24px",
}

const detailBoxStyle: CSSProperties = {
  backgroundColor: "#f8faf5",
  border: "1px solid #e3e9dd",
  borderRadius: "8px",
  margin: "0 0 24px",
  padding: "16px 20px",
}

const detailRowStyle: CSSProperties = {
  margin: "0 0 12px",
}

const detailLabelStyle: CSSProperties = {
  color: "#66705f",
  fontSize: "12px",
  fontWeight: 700,
  lineHeight: "16px",
  margin: "0 0 2px",
  textTransform: "uppercase",
}

const detailValueStyle: CSSProperties = {
  color: "#20241f",
  fontSize: "15px",
  lineHeight: "22px",
  margin: 0,
}

const noteStyle: CSSProperties = {
  color: "#3b4338",
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0 0 24px",
}

const buttonStyle: CSSProperties = {
  backgroundColor: "#20241f",
  borderRadius: "8px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: 700,
  padding: "12px 20px",
  textDecoration: "none",
}

const hrStyle: CSSProperties = {
  borderColor: "#e3e9dd",
  margin: "28px 0 16px",
}

const footerStyle: CSSProperties = {
  color: "#66705f",
  fontSize: "12px",
  lineHeight: "18px",
  margin: 0,
}

function readPlanFromPrice(
  subscription: Stripe.Subscription,
  env: NodeJS.ProcessEnv
): BillingPlan | null {
  const activePlans = new Set<BillingPlan>()

  for (const item of subscription.items.data) {
    const plan = readPlanFromSubscriptionItem(item, env)

    if (plan === "conflict") {
      return null
    }

    if (plan) {
      activePlans.add(plan)
    }
  }

  if (activePlans.size !== 1) {
    return null
  }

  return [...activePlans][0] ?? null
}

function compareCanonicalSubscriptions(
  first: CanonicalSubscriptionInput,
  second: CanonicalSubscriptionInput
) {
  const statusDifference =
    getBillingStatusRank(second.status) - getBillingStatusRank(first.status)

  if (statusDifference !== 0) {
    return statusDifference
  }

  return (
    getCanonicalSortTime(second.lastStripeEventCreatedAt) -
      getCanonicalSortTime(first.lastStripeEventCreatedAt) ||
    second.currentPeriodEnd.getTime() - first.currentPeriodEnd.getTime() ||
    second.createdAt.getTime() - first.createdAt.getTime()
  )
}

function readPlanFromConfiguredValue(
  value: string | null,
  planEnvNames: Record<StripePlan, string[]>,
  env: NodeJS.ProcessEnv
): BillingPlan | null {
  if (!value) {
    return null
  }

  for (const [plan, envNames] of Object.entries(planEnvNames)) {
    if (
      envNames.some((envName) => {
        const configuredValue = env[envName]

        return Boolean(configuredValue && configuredValue === value)
      })
    ) {
      return plan as BillingPlan
    }
  }

  return null
}

function readPlanFromSubscriptionItem(
  item: Stripe.SubscriptionItem,
  env: NodeJS.ProcessEnv
): BillingPlan | "conflict" | null {
  const pricePlan = readPlanFromConfiguredValue(
    item.price.id,
    stripePriceEnvNames,
    env
  )
  const productPlan = readPlanFromConfiguredValue(
    readStripeId(item.price.product),
    stripeProductEnvNames,
    env
  )

  if (pricePlan && productPlan && pricePlan !== productPlan) {
    return "conflict"
  }

  return productPlan ?? pricePlan
}

function getBillingStatusRank(status: BillingStatus) {
  if (status === "active" || status === "trialing") {
    return 4
  }

  if (status === "past_due") {
    return 3
  }

  if (status === "inactive") {
    return 2
  }

  if (status === "canceled") {
    return 1
  }

  return 0
}

function getCanonicalSortTime(value: Date | null) {
  return value?.getTime() ?? 0
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    value
  )
}
