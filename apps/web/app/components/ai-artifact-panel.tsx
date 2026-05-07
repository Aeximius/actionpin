import type { AiArtifactView } from "@workspace/types"

const unavailableMessages = {
  paid_plan_required: "AI guidance is available on paid plans.",
  private_repo_opt_in_required:
    "AI guidance for private repositories requires org opt-in.",
  ai_disabled: "AI guidance is disabled for this organization.",
  available: "AI guidance has not been generated yet.",
}

export function AiArtifactPanel({
  title,
  artifact,
}: {
  title: string
  artifact: AiArtifactView | null
}) {
  if (!artifact) {
    return null
  }

  return (
    <section className="rounded-md border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {title}
        </p>
        <span className="rounded-sm border border-border px-2 py-1 text-xs text-muted-foreground">
          {artifact.status}
        </span>
      </div>
      {artifact.contentMarkdown ? (
        <div className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
          {artifact.contentMarkdown}
        </div>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {unavailableMessages[artifact.availabilityReason]}
        </p>
      )}
    </section>
  )
}
