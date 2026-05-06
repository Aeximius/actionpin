import { notFound } from "next/navigation"
import { GitPullRequestArrow, Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../../components/app-shell"
import { DataTable, MetricTile, PageHeader, SeverityBadge, TableRow } from "../../components/ui-blocks"
import { findings, repositories } from "../../lib/demo-data"

const columns = ["1.2fr", "120px", "160px"]

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ repoId: string }>
}) {
  const { repoId } = await params
  const repo = repositories.find((candidate) => candidate.id === repoId)
  if (!repo) {
    notFound()
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Repository detail"
        title={repo.fullName}
        description="Workflow scan status, grouped findings, eligible auto-fixes, and recent scan history."
        action={<Button className="bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]"><Play className="size-4" /> Run scan</Button>}
      />
      <section className="mt-5 grid gap-4 md:grid-cols-4">
        <MetricTile label="Risk score" value={String(repo.riskScore)} detail="Repository posture" icon={GitPullRequestArrow} />
        <MetricTile label="Workflows" value={String(repo.workflowCount)} detail="Discovered files" icon={GitPullRequestArrow} />
        <MetricTile label="Findings" value={String(repo.openFindings)} detail="Open issues" icon={GitPullRequestArrow} />
        <MetricTile label="Auto-fixes" value={String(findings.filter((finding) => finding.autofixSupported).length)} detail="Eligible now" icon={GitPullRequestArrow} />
      </section>
      <section className="mt-5">
        <DataTable columns={columns}>
          {findings.map((finding) => (
            <TableRow key={finding.fingerprint} href={`/findings/${finding.fingerprint}`} columns={columns}>
              <span className="font-medium">{finding.ruleKey}</span>
              <SeverityBadge severity={finding.severity} />
              <span className="text-[#66705f]">{finding.filePath}</span>
            </TableRow>
          ))}
        </DataTable>
      </section>
    </AppShell>
  )
}
