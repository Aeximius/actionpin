import { AlertTriangle, BookOpenCheck, GitPullRequestArrow, Radar, ShieldCheck } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../components/app-shell"
import { DataTable, MetricTile, PageHeader, SeverityBadge, TableRow } from "../components/ui-blocks"
import { activity, findings, orgSummary } from "../lib/demo-data"

const columns = ["1fr", "140px", "160px"]

export default function DashboardPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Org overview"
        title={orgSummary.displayName}
        description="Posture summary across connected repositories, recent findings, open remediation PRs, and scan activity."
        action={<Button className="bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">Run org scan</Button>}
      />
      <section className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricTile label="Risk score" value={String(orgSummary.riskScore)} detail="Lower needs attention" icon={Radar} />
        <MetricTile label="Repositories" value={String(orgSummary.repoCount)} detail={`${orgSummary.privateRepoCount} private`} icon={BookOpenCheck} />
        <MetricTile label="New this week" value={String(orgSummary.newFindingsThisWeek)} detail="Across all repos" icon={AlertTriangle} />
        <MetricTile label="Fix PRs" value={String(orgSummary.openFixPrCount)} detail="Open remediation" icon={GitPullRequestArrow} />
        <MetricTile label="Plan" value={orgSummary.plan} detail={orgSummary.billingStatus} icon={ShieldCheck} />
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <DataTable columns={columns}>
          {findings.map((finding) => (
            <TableRow key={finding.fingerprint} href={`/findings/${finding.fingerprint}`} columns={columns}>
              <span className="font-medium">{finding.title}</span>
              <SeverityBadge severity={finding.severity} />
              <span className="text-[#66705f]">{finding.autofixSupported ? "Auto-fix ready" : "Manual review"}</span>
            </TableRow>
          ))}
        </DataTable>
        <div className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66705f]">
            Recent activity
          </p>
          <div className="mt-3 divide-y divide-[#ece9dd]">
            {activity.map((item) => (
              <div key={item.id} className="py-3 text-sm">
                <p className="font-medium">{item.message}</p>
                <p className="mt-1 text-[#66705f]">{item.repositoryName}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  )
}
