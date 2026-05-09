import { notFound } from "next/navigation"
import {
  CheckCircle2,
  CloudDownload,
  Info,
  Rocket,
  XCircle,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"
import type { BillingPlan, BillingStatus } from "@workspace/types"

import { AppShell } from "../components/app-shell"
import { PageHeader } from "../components/ui-blocks"
import { getBillingStatusMeta } from "../lib/billing-status"
import { getBillingData } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Billing",
  description:
    "Manage your action pin subscription, repository limits, billing history, and payment state.",
})

export default async function BillingPage() {
  const session = await requireWorkspaceSession("/billing")
  const billing = await getBillingData(session.user.email)

  if (!billing) {
    notFound()
  }

  const privateRepoUsagePercent = getUsagePercent(
    billing.scannedPrivateRepoCount,
    billing.privateRepoLimit
  )
  const scannedRepoUsagePercent = getUsagePercent(
    billing.scannedRepositoryCount,
    billing.repositoryCount
  )

  return (
    <AppShell>
      <PageHeader
        title="Billing"
        description="Manage your subscription, view payment history, and update billing details in one place."
      />

      <section className="mt-6">
        <h2 className="text-lg font-semibold text-foreground">
          Subscription overview
        </h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <CurrentPlanCard
            billingStatus={billing.billingStatus}
            canManageBilling={billing.canManageBilling}
            plan={billing.plan}
          />
          <UsageSummaryCard
            items={[
              {
                label: "Private repositories",
                value: formatLimitUsage(
                  billing.scannedPrivateRepoCount,
                  billing.privateRepoLimit
                ),
                percent: privateRepoUsagePercent,
                tone: "primary",
              },
              {
                label: "Repositories with scanning enabled",
                value: String(billing.scannedRepositoryCount),
                percent: scannedRepoUsagePercent,
                tone: "secondary",
              },
            ]}
          />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-foreground">
          Billing history
        </h2>
        <div className="mt-4 overflow-hidden rounded-md border border-border bg-card text-card-foreground shadow-sm">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {billing.paymentHistory.length > 0 ? (
                billing.paymentHistory.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>{payment.date}</TableCell>
                    <TableCell>{payment.description}</TableCell>
                    <TableCell>{payment.amount}</TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell>
                      {payment.invoiceUrl ? (
                        <a
                          className="inline-flex items-center gap-2 font-medium text-foreground underline-offset-4 hover:underline"
                          href={payment.invoiceUrl}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Download invoice
                          <CloudDownload className="size-4" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-muted-foreground italic">
                          No action available
                          <Info className="size-4" />
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    className="h-24 text-center text-muted-foreground"
                    colSpan={5}
                  >
                    {billing.paymentHistoryAvailable
                      ? "No payment history is available for this workspace."
                      : "Payment history is temporarily unavailable."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </AppShell>
  )
}

function CurrentPlanCard({
  billingStatus,
  canManageBilling,
  plan,
}: {
  billingStatus: BillingStatus
  canManageBilling: boolean
  plan: BillingPlan
}) {
  const statusMeta = getBillingStatusMeta(billingStatus)

  return (
    <article className="rounded-md border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <h3 className="text-base font-semibold">Current plan</h3>
        <BillingStatusBadge status={billingStatus} />
      </div>
      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex rounded-md bg-secondary px-2.5 py-1 text-sm font-medium text-secondary-foreground">
            {formatPlanLabel(plan)}
          </span>
          <p className="mt-3 text-3xl font-semibold tracking-tight">
            {statusMeta.headline}
          </p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {statusMeta.description}
          </p>
        </div>
        {canManageBilling ? (
          <form action="/api/billing/portal" method="post">
            <Button className="w-full sm:w-auto" size="app" type="submit">
              Upgrade
              <Rocket className="size-4" />
            </Button>
          </form>
        ) : (
          <Button className="w-full sm:w-auto" disabled size="app" type="button">
            Upgrade
            <Rocket className="size-4" />
          </Button>
        )}
      </div>
    </article>
  )
}

function UsageSummaryCard({
  items,
}: {
  items: {
    label: string
    value: string
    percent: number
    tone: "primary" | "secondary"
  }[]
}) {
  return (
    <article className="rounded-md border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="border-b border-border pb-4">
        <h3 className="text-base font-semibold">Usage summary</h3>
      </div>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-2xl font-semibold tracking-tight">
                {item.value}
              </p>
              <p className="text-sm text-muted-foreground">{item.percent}%</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full",
                  item.tone === "primary" ? "bg-primary" : "bg-secondary"
                )}
                style={{ width: `${item.percent}%` }}
              />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
    </article>
  )
}

function PaymentStatusBadge({
  status,
}: {
  status: "paid" | "failed" | "open" | "void" | "uncollectible" | "draft"
}) {
  const isPaid = status === "paid"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium capitalize",
        isPaid
          ? "bg-primary/10 text-primary"
          : "bg-destructive/10 text-destructive"
      )}
    >
      {isPaid ? (
        <CheckCircle2 className="size-3.5" />
      ) : (
        <XCircle className="size-3.5" />
      )}
      {status.replace("_", " ")}
    </span>
  )
}

function BillingStatusBadge({ status }: { status: BillingStatus }) {
  const statusMeta = getBillingStatusMeta(status)

  return (
    <span
      className={cn(
        "rounded-md px-2 py-1 text-xs font-medium",
        statusMeta.tone === "positive"
          ? "bg-primary/10 text-primary"
          : statusMeta.tone === "attention"
            ? "bg-destructive/10 text-destructive"
            : "bg-secondary text-secondary-foreground"
      )}
    >
      {statusMeta.badgeLabel}
    </span>
  )
}

function getUsagePercent(value: number, limit: number | null) {
  if (limit === null) {
    return value > 0 ? 100 : 0
  }

  if (limit <= 0) {
    return 0
  }

  return Math.min(100, Math.round((value / limit) * 100))
}

function formatLimitUsage(value: number, limit: number | null) {
  return limit === null ? String(value) : `${value}/${limit}`
}

function formatPlanLabel(plan: BillingPlan) {
  return `${plan[0]?.toUpperCase() ?? ""}${plan.slice(1)} Plan`
}
