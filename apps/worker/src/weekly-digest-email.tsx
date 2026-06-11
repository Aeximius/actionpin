import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components"
import { render } from "@react-email/render"
import type { CSSProperties } from "react"

import type { FindingSummaryInput } from "@workspace/ai"

export interface WeeklyDigestEmailProps {
  aiDigestMarkdown: string | null
  newFindingsCount: number
  openFixPrCount: number
  organizationName: string
  resolvedFindingsCount: number
  topFindings: FindingSummaryInput[]
}

export async function renderWeeklyDigestEmail(props: WeeklyDigestEmailProps) {
  const email = <WeeklyDigestEmail {...props} />

  const [html, text] = await Promise.all([
    render(email),
    render(email, { plainText: true }),
  ])

  return { html, text }
}

function WeeklyDigestEmail({
  aiDigestMarkdown,
  newFindingsCount,
  openFixPrCount,
  organizationName,
  resolvedFindingsCount,
  topFindings,
}: WeeklyDigestEmailProps) {
  const previewText = `${newFindingsCount} new findings, ${resolvedFindingsCount} resolved, ${openFixPrCount} open fix PRs`
  const hasFindings = topFindings.length > 0

  return (
    <Html lang="en">
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={styles.body}>
        <Container style={styles.shell}>
          <Section style={styles.brandRow}>
            <Text style={styles.brandMark}>AP</Text>
            <Text style={styles.brandName}>ActionPin</Text>
          </Section>

          <Section style={styles.hero}>
            <Text style={styles.eyebrow}>Weekly security digest</Text>
            <Heading as="h1" style={styles.title}>
              {organizationName} weekly ActionPin digest
            </Heading>
            <Text style={styles.subtitle}>
              A concise summary of GitHub Actions posture changes, high-priority
              workflow findings, and fix activity for this week.
            </Text>
          </Section>

          <Section style={styles.metrics}>
            <Row>
              <MetricColumn
                label="New open findings"
                value={newFindingsCount}
                tone="warning"
              />
              <MetricColumn
                label="Resolved findings"
                value={resolvedFindingsCount}
                tone="success"
              />
              <MetricColumn
                label="Open fix PRs"
                value={openFixPrCount}
                tone="neutral"
              />
            </Row>
          </Section>

          <Section style={styles.card}>
            <Heading as="h2" style={styles.sectionTitle}>
              Top findings
            </Heading>
            {hasFindings ? (
              topFindings.map((finding) => (
                <FindingCard
                  key={`${finding.repository}:${finding.filePath}:${finding.title}`}
                  finding={finding}
                />
              ))
            ) : (
              <Text style={styles.emptyState}>
                No open findings currently need attention.
              </Text>
            )}
          </Section>

          {aiDigestMarkdown ? (
            <Section style={styles.card}>
              <Heading as="h2" style={styles.sectionTitle}>
                AI summary
              </Heading>
              {aiDigestMarkdown.split("\n").map((line, index) => (
                <Text key={`${line}-${index}`} style={styles.aiText}>
                  {line || " "}
                </Text>
              ))}
            </Section>
          ) : null}

          <Section style={styles.footer}>
            <Hr style={styles.footerRule} />
            <Text style={styles.footerText}>
              You are receiving this digest because you are listed as an
              ActionPin digest recipient for {organizationName}.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

function MetricColumn({
  label,
  tone,
  value,
}: {
  label: string
  tone: "neutral" | "success" | "warning"
  value: number
}) {
  const accentByTone = {
    neutral: "#334155",
    success: "#047857",
    warning: "#b45309",
  } satisfies Record<typeof tone, string>

  return (
    <Column style={styles.metricColumn}>
      <Section style={styles.metricBox}>
        <Text style={{ ...styles.metricValue, color: accentByTone[tone] }}>
          {value}
        </Text>
        <Text style={styles.metricLabel}>
          {label}: {value}
        </Text>
      </Section>
    </Column>
  )
}

function FindingCard({ finding }: { finding: FindingSummaryInput }) {
  return (
    <Section style={styles.findingCard}>
      <Text style={styles.findingSeverity}>
        {finding.severity.toUpperCase()}
      </Text>
      <Heading as="h3" style={styles.findingTitle}>
        {finding.title}
      </Heading>
      <Text style={styles.findingLocation}>
        {finding.repository}:{finding.filePath}
      </Text>
      <Text style={styles.findingSummary}>{finding.summary}</Text>
      <Text style={styles.findingMeta}>
        Rule: {finding.ruleKey}
        {finding.autofixSupported ? " | Autofix available" : ""}
      </Text>
    </Section>
  )
}

const styles = {
  aiText: {
    color: "#334155",
    fontSize: "15px",
    lineHeight: "23px",
    margin: "0 0 10px",
  },
  body: {
    backgroundColor: "#f5f7fb",
    color: "#172033",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    margin: 0,
  },
  brandMark: {
    backgroundColor: "#172033",
    borderRadius: "8px",
    color: "#ffffff",
    display: "inline-block",
    fontSize: "13px",
    fontWeight: 700,
    letterSpacing: "0",
    lineHeight: "32px",
    margin: "0 10px 0 0",
    textAlign: "center",
    width: "32px",
  },
  brandName: {
    color: "#172033",
    display: "inline-block",
    fontSize: "15px",
    fontWeight: 700,
    lineHeight: "32px",
    margin: 0,
    verticalAlign: "top",
  },
  brandRow: {
    padding: "28px 0 18px",
  },
  card: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    margin: "0 0 18px",
    padding: "26px 28px",
  },
  emptyState: {
    backgroundColor: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    color: "#475569",
    fontSize: "15px",
    lineHeight: "22px",
    margin: 0,
    padding: "16px",
  },
  eyebrow: {
    color: "#64748b",
    fontSize: "13px",
    fontWeight: 700,
    letterSpacing: "0",
    lineHeight: "18px",
    margin: "0 0 12px",
    textTransform: "uppercase",
  },
  findingCard: {
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    margin: "0 0 12px",
    padding: "18px",
  },
  findingLocation: {
    color: "#475569",
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    fontSize: "13px",
    lineHeight: "20px",
    margin: "0 0 12px",
  },
  findingMeta: {
    color: "#64748b",
    fontSize: "13px",
    lineHeight: "20px",
    margin: "12px 0 0",
  },
  findingSeverity: {
    color: "#b45309",
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "0",
    lineHeight: "16px",
    margin: "0 0 8px",
  },
  findingSummary: {
    color: "#334155",
    fontSize: "14px",
    lineHeight: "22px",
    margin: 0,
  },
  findingTitle: {
    color: "#172033",
    fontSize: "17px",
    fontWeight: 700,
    lineHeight: "24px",
    margin: "0 0 8px",
  },
  footer: {
    padding: "8px 0 32px",
  },
  footerRule: {
    borderColor: "#dbe3ef",
    margin: "0 0 16px",
  },
  footerText: {
    color: "#64748b",
    fontSize: "12px",
    lineHeight: "18px",
    margin: 0,
  },
  hero: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    margin: "0 0 18px",
    padding: "32px 34px",
  },
  metricBox: {
    backgroundColor: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "18px 16px",
  },
  metricColumn: {
    padding: "0 6px 0 0",
    width: "33.333%",
  },
  metricLabel: {
    color: "#475569",
    fontSize: "13px",
    lineHeight: "18px",
    margin: "4px 0 0",
  },
  metrics: {
    margin: "0 0 18px",
  },
  metricValue: {
    fontSize: "28px",
    fontWeight: 800,
    lineHeight: "34px",
    margin: 0,
  },
  sectionTitle: {
    color: "#172033",
    fontSize: "20px",
    fontWeight: 800,
    lineHeight: "26px",
    margin: "0 0 18px",
  },
  shell: {
    margin: "0 auto",
    maxWidth: "680px",
    padding: "0 24px",
  },
  subtitle: {
    color: "#475569",
    fontSize: "16px",
    lineHeight: "25px",
    margin: 0,
  },
  title: {
    color: "#172033",
    fontSize: "30px",
    fontWeight: 800,
    letterSpacing: "0",
    lineHeight: "38px",
    margin: "0 0 14px",
  },
} satisfies Record<string, CSSProperties>
