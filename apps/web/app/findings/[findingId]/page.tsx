import { notFound } from "next/navigation"
import { revalidatePath } from "next/cache"
import { GitPullRequestArrow } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../../components/app-shell"
import { AiArtifactPanel } from "../../components/ai-artifact-panel"
import {
  PageHeader,
  RemediationBadge,
  SeverityBadge,
} from "../../components/ui-blocks"
import {
  getFindingDetailData,
  queueFindingFixPullRequest,
} from "../../lib/data-access"
import { requireWorkspaceSession } from "../../lib/server-session"
import { buildNoIndexMetadata } from "../../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Finding Detail",
  description:
    "Inspect a workflow security finding, review the recommended fix, and create a remediation pull request in action pin.",
})

export default async function FindingDetailPage({
  params,
}: {
  params: Promise<{ findingId: string }>
}) {
  const session = await requireWorkspaceSession("/findings")
  const { findingId } = await params
  const finding = await getFindingDetailData(session.user.email, findingId)

  if (!finding) {
    notFound()
  }

  async function createFixPrAction() {
    "use server"

    const actionSession = await requireWorkspaceSession("/findings")
    await queueFindingFixPullRequest({
      userEmail: actionSession.user.email,
      findingFingerprint: findingId,
    })
    revalidatePath(`/findings/${findingId}`)
  }

  return (
    <AppShell>
      <PageHeader
        title={finding.title}
        description={finding.summary}
        action={<SeverityBadge severity={finding.severity} />}
      />
      <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="rounded-md border border-border bg-card p-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                Rule
              </dt>
              <dd className="mt-1 font-medium">{finding.ruleKey}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                Workflow
              </dt>
              <dd className="mt-1 font-medium">{finding.filePath}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                Lines
              </dt>
              <dd className="mt-1 font-medium">
                {finding.lineStart ?? "workflow-level"}
              </dd>
            </div>
            <div>
              <dt className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                Remediation
              </dt>
              <dd className="mt-1 font-medium">
                <RemediationBadge
                  autofixSupported={finding.autofixSupported}
                  fixMode={finding.fixMode}
                />
              </dd>
            </div>
          </dl>
          <pre className="mt-5 overflow-x-auto rounded-md bg-foreground p-4 text-xs text-background">
            {finding.offendingSnippet ??
              "No exact snippet available for this workflow-level finding."}
          </pre>
        </div>
        <aside className="rounded-md border border-border bg-card p-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Recommended fix
          </p>
          <p className="mt-3 text-sm leading-6">{finding.recommendedFix}</p>
          <p className="mt-5 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Why this matters
          </p>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {finding.detailsMarkdown}
          </p>
          {finding.autofixSupported ? (
            <form action={createFixPrAction}>
              <Button
                type="submit"
                size="app"
                className="mt-5 w-full bg-primary text-primary-foreground hover:bg-primary/80"
              >
                <GitPullRequestArrow className="size-4" />
                Create fix PR
              </Button>
            </form>
          ) : null}
        </aside>
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-2">
        <AiArtifactPanel
          title="AI risk explanation"
          artifact={finding.aiExplainer}
        />
        <AiArtifactPanel
          title={
            finding.fixMode === "assisted"
              ? "Guided remediation"
              : "AI remediation plan"
          }
          artifact={finding.aiRemediationPlan}
        />
      </section>
    </AppShell>
  )
}
