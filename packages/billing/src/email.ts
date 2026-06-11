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
