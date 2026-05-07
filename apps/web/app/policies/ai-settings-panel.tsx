"use client"

import { useState, useTransition } from "react"
import { RefreshCw, ShieldCheck } from "lucide-react"

import type { AiArtifactView, OrganizationAiSettings } from "@workspace/types"
import { Button } from "@workspace/ui/components/button"

import { AiArtifactPanel } from "../components/ai-artifact-panel"

export function AiSettingsPanel({
  aiSettings,
  policyRecommendation,
}: {
  aiSettings: OrganizationAiSettings
  policyRecommendation: AiArtifactView
}) {
  const [isPrivateAiEnabled, setIsPrivateAiEnabled] = useState(
    aiSettings.aiPrivateRepoOptIn
  )
  const [isPending, startTransition] = useTransition()

  function updatePrivateRepoOptIn(enabled: boolean) {
    startTransition(async () => {
      const response = await fetch("/api/ai/private-repo-opt-in", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      })

      if (response.ok) {
        setIsPrivateAiEnabled(enabled)
      }
    })
  }

  function refreshPolicyRecommendation() {
    startTransition(async () => {
      await fetch("/api/ai/policy-recommendation", {
        method: "POST",
      })
    })
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="rounded-md border border-border bg-card p-4">
        <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          AI settings
        </p>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Advisory AI guidance is available on paid plans. Private repository
          workflow content is only sent after org opt-in.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={isPending}
            onClick={() => updatePrivateRepoOptIn(!isPrivateAiEnabled)}
            className="bg-primary text-primary-foreground hover:bg-primary/80"
          >
            <ShieldCheck className="size-4" />
            {isPrivateAiEnabled ? "Disable private AI" : "Enable private AI"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending || !aiSettings.availability.enabled}
            onClick={refreshPolicyRecommendation}
          >
            <RefreshCw className="size-4" />
            Refresh recommendation
          </Button>
        </div>
      </div>
      <AiArtifactPanel
        title="Suggested starting policy"
        artifact={policyRecommendation}
      />
    </section>
  )
}
