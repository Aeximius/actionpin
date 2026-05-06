import { BadgeDollarSign, LockKeyhole, ShieldCheck } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { MetricTile, PageHeader } from "../components/ui-blocks"
import { orgSummary } from "../lib/demo-data"

export default function BillingPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Billing"
        title="Plan and private repo access"
        description="Private repository scanning, remediation PRs, policies, and weekly digests are gated by active subscription status."
        action={<Button className="bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">Open checkout</Button>}
      />
      <section className="mt-5 grid gap-4 md:grid-cols-3">
        <MetricTile label="Current plan" value={orgSummary.plan} detail={orgSummary.billingStatus} icon={BadgeDollarSign} />
        <MetricTile label="Private repos" value={String(orgSummary.privateRepoCount)} detail="Scanning enabled" icon={LockKeyhole} />
        <MetricTile label="Commercial readiness" value="live" detail="Stripe webhook configured" icon={ShieldCheck} />
      </section>
    </AppShell>
  )
}
