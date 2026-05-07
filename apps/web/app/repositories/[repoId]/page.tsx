import { notFound } from "next/navigation"
import { GitPullRequestArrow, Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../../components/app-shell"
import { MetricTile, PageHeader } from "../../components/ui-blocks"
import { getRepositoryDetailData } from "../../lib/data-access"
import { requireWorkspaceSession } from "../../lib/server-session"
import { RepositoryFindingsTable } from "./repository-findings-table"

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ repoId: string }>
}) {
  const session = await requireWorkspaceSession("/repositories")
  const { repoId } = await params
  const data = await getRepositoryDetailData(session.user.email, repoId)

  if (!data) {
    notFound()
  }

  const repo = data.repository

  return (
    <AppShell>
      <PageHeader
        eyebrow="Repository detail"
        title={repo.fullName}
        description="Workflow scan status, grouped findings, eligible auto-fixes, and recent scan history."
        action={
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80">
            <Play className="size-4" /> Run scan
          </Button>
        }
      />
      <section className="mt-5 grid gap-4 md:grid-cols-4">
        <MetricTile
          label="Risk score"
          value={String(repo.riskScore)}
          detail="Repository posture"
          icon={GitPullRequestArrow}
        />
        <MetricTile
          label="Workflows"
          value={String(repo.workflowCount)}
          detail="Discovered files"
          icon={GitPullRequestArrow}
        />
        <MetricTile
          label="Findings"
          value={String(repo.openFindings)}
          detail="Open issues"
          icon={GitPullRequestArrow}
        />
        <MetricTile
          label="Auto-fixes"
          value={String(
            data.findings.filter((finding) => finding.autofixSupported).length
          )}
          detail="Eligible now"
          icon={GitPullRequestArrow}
        />
      </section>
      <section className="mt-5">
        <RepositoryFindingsTable findings={data.findings} />
      </section>
    </AppShell>
  )
}
