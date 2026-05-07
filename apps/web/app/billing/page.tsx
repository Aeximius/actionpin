import { notFound } from "next/navigation"
import { BadgeDollarSign, LockKeyhole, ShieldCheck } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { MetricTile, PageHeader } from "../components/ui-blocks"
import { getBillingData } from "../lib/data-access"
import { requireWorkspaceSession } from "../lib/server-session"

export default async function BillingPage() {
  const session = await requireWorkspaceSession("/billing")
  const billing = await getBillingData(session.user.email)

  if (!billing) {
    notFound()
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Billing"
        title="Plan and private repo access"
        description="Private repository scanning, remediation PRs, policies, and weekly digests are gated by active subscription status."
        action={
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80">
            Open checkout
          </Button>
        }
      />
      <section className="mt-5 grid gap-4 md:grid-cols-3">
        <MetricTile
          label="Current plan"
          value={billing.plan}
          detail={billing.billingStatus}
          icon={BadgeDollarSign}
        />
        <MetricTile
          label="Private repos"
          value={String(billing.privateRepoCount)}
          detail={
            billing.privateRepoScanningEnabled
              ? "Scanning enabled"
              : "Requires active plan"
          }
          icon={LockKeyhole}
        />
        <MetricTile
          label="Commercial readiness"
          value={billing.billingStatus === "active" ? "live" : "pending"}
          detail="Stripe webhook configured"
          icon={ShieldCheck}
        />
      </section>
    </AppShell>
  )
}
