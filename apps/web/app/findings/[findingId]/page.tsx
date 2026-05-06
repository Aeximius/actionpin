import { notFound } from "next/navigation"
import { GitPullRequestArrow } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppShell } from "../../components/app-shell"
import { PageHeader, SeverityBadge } from "../../components/ui-blocks"
import { findings } from "../../lib/demo-data"

export default async function FindingDetailPage({
  params,
}: {
  params: Promise<{ findingId: string }>
}) {
  const { findingId } = await params
  const finding = findings.find((candidate) => candidate.fingerprint === findingId)
  if (!finding) {
    notFound()
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Finding detail"
        title={finding.title}
        description={finding.summary}
        action={<SeverityBadge severity={finding.severity} />}
      />
      <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[#66705f]">Rule</dt>
              <dd className="mt-1 font-medium">{finding.ruleKey}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[#66705f]">Workflow</dt>
              <dd className="mt-1 font-medium">{finding.filePath}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[#66705f]">Lines</dt>
              <dd className="mt-1 font-medium">{finding.lineStart ?? "workflow-level"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.14em] text-[#66705f]">Auto-fix</dt>
              <dd className="mt-1 font-medium">{finding.autofixSupported ? "supported" : "not supported"}</dd>
            </div>
          </dl>
          <pre className="mt-5 overflow-x-auto rounded-md bg-[#20241f] p-4 text-xs text-[#f6f5f0]">
            {finding.offendingSnippet ?? "No exact snippet available for this workflow-level finding."}
          </pre>
        </div>
        <aside className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66705f]">
            Recommended fix
          </p>
          <p className="mt-3 text-sm leading-6">{finding.recommendedFix}</p>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#66705f]">
            Why this matters
          </p>
          <p className="mt-3 text-sm leading-6 text-[#4f584d]">{finding.detailsMarkdown}</p>
          {finding.autofixSupported ? (
            <Button className="mt-5 w-full bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
              <GitPullRequestArrow className="size-4" />
              Create fix PR
            </Button>
          ) : null}
        </aside>
      </section>
    </AppShell>
  )
}
