import Link from "next/link"
import { redirect } from "next/navigation"
import { CheckCircle2, CircleDashed } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ProviderLogo } from "../components/provider-logo"
import {
  getOnboardingData,
  tryCompleteMissingGitHubInstallation,
} from "../lib/data-access"
import { requirePageSession } from "../lib/server-session"
import { AiSettingsPanel } from "../policies/ai-settings-panel"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Onboarding",
  description:
    "Finish setting up action pin, connect GitHub, and start your first GitHub Actions security scan.",
})

const connectedSteps = [
  { label: "GitHub installation received", status: "done" },
  { label: "Repositories synced", status: "done" },
  { label: "Initial scans queued", status: "done" },
  { label: "Workspace ready", status: "done" },
] as const

const disconnectedSteps = [
  { label: "Signed in", status: "done" },
  { label: "GitHub App installation", status: "pending" },
  { label: "Repository sync", status: "pending" },
  { label: "Initial scan", status: "pending" },
]

type OnboardingStep = (typeof connectedSteps | typeof disconnectedSteps)[number]

type OnboardingPageProps = {
  searchParams?: Promise<{
    error?: string | string[]
  }>
}

function StepStatusIcon({ status }: Pick<OnboardingStep, "status">) {
  if (status === "done") {
    return <CheckCircle2 className="size-4 text-primary" />
  }

  return <CircleDashed className="size-4 text-muted-foreground" />
}

const onboardingCopy = {
  connected: {
    eyebrow: "Workspace ready",
    title: "action pin is ready",
    description:
      "Your workspace is connected. Open the overview to review repositories, workflow findings, policies, and recent security activity.",
  },
  disconnected: {
    eyebrow: "Connect GitHub",
    title: "Install the GitHub App to create your workspace",
    description:
      "No GitHub organization is connected yet. If GitHub leaves you on its installation page after install, come back here and action pin will finish setup automatically.",
  },
} as const

const onboardingAction = {
  connected: {
    href: "/dashboard",
    label: "Open overview",
  },
  disconnected: {
    href: "/connect",
    label: "Install GitHub App",
  },
} as const

const onboardingSteps = {
  connected: connectedSteps,
  disconnected: disconnectedSteps,
} as const

function OnboardingAction({
  state,
}: {
  state: keyof typeof onboardingAction
}) {
  const action = onboardingAction[state]

  return (
    <Button
      asChild
      size="app"
      className="mt-6 bg-primary text-primary-foreground hover:bg-primary/80"
    >
      <Link href={action.href} prefetch={false}>
        {state === "disconnected" ? (
          <ProviderLogo provider="github" className="dark:invert-0" />
        ) : null}
        {action.label}
      </Link>
    </Button>
  )
}

function OnboardingError({ error }: { error?: string }) {
  if (!error) {
    return null
  }

  const message =
    error === "github_installation_incomplete"
      ? "GitHub did not return a complete installation callback. Start the install again from action pin."
      : "GitHub installation could not be finalized. Check the GitHub App callback URL and production environment variables, then try again."

  return (
    <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </div>
  )
}

function OnboardingSteps({
  steps,
}: {
  steps: readonly OnboardingStep[]
}) {
  return (
    <div className="mt-6 divide-y divide-border">
      {steps.map((step) => (
        <div
          key={step.label}
          className="flex items-center justify-between py-3 text-sm"
        >
          <span>{step.label}</span>
          <StepStatusIcon status={step.status} />
        </div>
      ))}
    </div>
  )
}

function OnboardingPanel({
  state,
}: {
  state: keyof typeof onboardingCopy
}) {
  const copy = onboardingCopy[state]

  return (
    <section className="rounded-md border border-border bg-card p-5">
      <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
        {copy.eyebrow}
      </p>
      <h1 className="mt-3 text-3xl font-semibold">{copy.title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        {copy.description}
      </p>
      <OnboardingSteps steps={onboardingSteps[state]} />
      <OnboardingAction state={state} />
    </section>
  )
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const session = await requirePageSession("/onboarding")
  const params = await searchParams
  const error = Array.isArray(params?.error) ? params.error[0] : params?.error
  let data = await getOnboardingData(session.user.email)

  if (!data) {
    try {
      const completedInstallation = await tryCompleteMissingGitHubInstallation({
        authUserId: session.user.id,
        fallbackEmail: session.user.email,
        fallbackName: session.user.name,
        fallbackAvatarUrl: session.user.image,
      })

      if (completedInstallation) {
        redirect("/onboarding?synced=1")
      }
    } catch (recoveryError) {
      console.error("GitHub onboarding recovery failed", recoveryError)
    }

    data = await getOnboardingData(session.user.email)
  }

  const state = data ? "connected" : "disconnected"

  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 text-foreground">
      <div className="w-full max-w-3xl space-y-5">
        <OnboardingError error={error} />
        <OnboardingPanel state={state} />
        {data ? (
          <AiSettingsPanel
            aiSettings={data.aiSettings}
            policyRecommendation={data.policyRecommendation}
          />
        ) : null}
      </div>
    </main>
  )
}
