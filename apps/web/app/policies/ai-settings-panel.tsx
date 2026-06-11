"use client"

import { useState, useTransition } from "react"
import { CheckCircle2, RefreshCw, ShieldCheck, Sparkles } from "lucide-react"

import type { AiArtifactView, OrganizationAiSettings } from "@workspace/types"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"

import { AiArtifactPanel } from "../components/ai-artifact-panel"

export function AiSettingsPanel({
  aiSettings,
  policyRecommendation,
}: {
  aiSettings: OrganizationAiSettings
  policyRecommendation: AiArtifactView | null
}) {
  const [isPrivateAiEnabled, setIsPrivateAiEnabled] = useState(
    aiSettings.aiPrivateRepoOptIn
  )
  const [isUpgradeDialogOpen, setIsUpgradeDialogOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const isAiGuidanceAvailable = aiSettings.availability.enabled
  const shouldShowRefreshRecommendation =
    isAiGuidanceAvailable && isPrivateAiEnabled

  function updatePrivateRepoOptIn(enabled: boolean) {
    if (
      enabled &&
      !isAiGuidanceAvailable &&
      aiSettings.availability.reason === "paid_plan_required"
    ) {
      setIsUpgradeDialogOpen(true)
      return
    }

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
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-md border border-border/70 bg-background/30 p-3 sm:flex-row sm:items-center sm:justify-between">
        <Label className="min-w-0 flex-1 items-center gap-3" htmlFor="enable-ai">
          <Switch
            id="enable-ai"
            checked={isPrivateAiEnabled}
            disabled={isPending}
            onCheckedChange={updatePrivateRepoOptIn}
          />
          <div className="min-w-0">
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <ShieldCheck className="size-4 text-primary" />
              Enable AI
            </span>
            <span className="mt-0.5 block text-sm text-muted-foreground">
              Unlock policy guidance and safer workflow recommendations for
              private repositories.
            </span>
          </div>
        </Label>
        {shouldShowRefreshRecommendation ? (
          <Button
            type="button"
            size="app"
            variant="ghost"
            disabled={isPending}
            onClick={refreshPolicyRecommendation}
          >
            <RefreshCw className="size-4" />
            Refresh recommendation
          </Button>
        ) : null}
      </div>
      {isAiGuidanceAvailable ? (
        <AiArtifactPanel
          title="Suggested starting policy"
          artifact={policyRecommendation}
        />
      ) : null}
      <Dialog open={isUpgradeDialogOpen} onOpenChange={setIsUpgradeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              Unlock AI workflow guidance
            </DialogTitle>
            <DialogDescription className="leading-6">
              AI guidance is available on active paid plans. Upgrade to
              Starter or higher to get faster workflow hardening with
              recommendations your team can review and apply right away.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 rounded-md border border-border/70 bg-muted/30 p-4">
            <p className="text-sm font-medium text-foreground">
              What you get with a paid plan
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                Suggested starting policies for safer GitHub Actions defaults.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                AI-backed remediation guidance to help engineers fix workflow
                issues with less back-and-forth.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                Private repository coverage, recurring scans, and reviewable fix
                PRs in the same workflow.
              </li>
            </ul>
          </div>
          <div className="rounded-md border border-border/70 bg-background/40 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Plan requirements</p>
            <p className="mt-1 leading-6">
              AI guidance requires an active Starter, Team, or Enterprise plan.
              After upgrading, you can turn on AI for private repositories here
              with one switch.
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              size="app"
              variant="outline"
              onClick={() => setIsUpgradeDialogOpen(false)}
            >
              Maybe later
            </Button>
            <form action="/api/billing/checkout" method="post">
              <input type="hidden" name="plan" value="starter" />
              <input type="hidden" name="interval" value="monthly" />
              <Button size="app" type="submit">
                Upgrade to Starter
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
