import { notFound } from "next/navigation"
import { revalidatePath } from "next/cache"
import { GitPullRequestArrow, Play } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../../components/app-shell"
import { MetricTile, PageHeader } from "../../components/ui-blocks"
import {
  getRepositoryDetailData,
  queueRepositorySafeHardening,
  queueManualRepositoryScan,
} from "../../lib/data-access"
import { requireWorkspaceSession } from "../../lib/server-session"
import { RepositoryFindingsTable } from "./repository-findings-table"
import { buildNoIndexMetadata } from "../../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Repository Detail",
  description:
    "Inspect workflow coverage, scan history, open findings, and auto-fix eligibility for a connected repository in action pin.",
})

function formatScanTime(value: Date | null) {
  return value ? value.toISOString() : "Not completed"
}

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
  async function runScanAction() {
    "use server"

    const actionSession = await requireWorkspaceSession("/repositories")
    await queueManualRepositoryScan({
      userEmail: actionSession.user.email,
      repositoryId: repoId,
    })
    revalidatePath(`/repositories/${repoId}`)
  }

  async function runSafeHardeningAction() {
    "use server"

    const actionSession = await requireWorkspaceSession("/repositories")
    await queueRepositorySafeHardening({
      userEmail: actionSession.user.email,
      repositoryId: repoId,
    })
    revalidatePath(`/repositories/${repoId}`)
  }

  return (
    <AppShell>
      <PageHeader
        title={repo.fullName}
        description="Workflow scan status, grouped findings, eligible auto-fixes, and recent scan history."
        action={
          <div className="flex flex-wrap gap-2">
            <form action={runSafeHardeningAction}>
              <Button type="submit" size="app" variant="outline">
                <GitPullRequestArrow className="size-4" />
                Fix safe findings
              </Button>
            </form>
            <form action={runScanAction}>
              <Button
                type="submit"
                size="app"
                className="bg-primary text-primary-foreground hover:bg-primary/80"
              >
                <Play className="size-4" /> Run scan
              </Button>
            </form>
          </div>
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
      <section className="mt-5 rounded-md border bg-card p-4 text-card-foreground">
        <h2 className="text-sm font-semibold">Recent scans</h2>
        <div className="mt-3 divide-y divide-border text-sm">
          {data.scanHistory.length > 0 ? (
            data.scanHistory.map((scan) => (
              <div
                key={scan.id}
                className="grid gap-2 py-3 md:grid-cols-[1fr_1fr_2fr]"
              >
                <span className="font-medium capitalize">{scan.status}</span>
                <span className="text-muted-foreground">
                  {scan.triggerType.replace("_", " ")}
                </span>
                <span className="text-muted-foreground">
                  {formatScanTime(scan.completedAt)}
                  {scan.errorMessage ? ` - ${scan.errorMessage}` : ""}
                </span>
              </div>
            ))
          ) : (
            <p className="py-3 text-muted-foreground">No scans have run yet.</p>
          )}
        </div>
      </section>
    </AppShell>
  )
}
