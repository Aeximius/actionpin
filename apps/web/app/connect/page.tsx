import { CheckCircle2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppBrand } from "../components/app-brand"
import { ProviderLogo } from "../components/provider-logo"
import { encodeGitHubInstallState } from "../lib/github-install-state"
import { requirePageSession } from "../lib/server-session"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Connect GitHub",
  description:
    "Install the action pin GitHub App to scan workflows, open reviewable fix PRs, and enforce GitHub Actions guardrails.",
})

function getAppOrigin() {
  return (
    process.env.BETTER_AUTH_URL ??
    process.env.APP_URL ??
    "http://localhost:3000"
  )
}

function buildGitHubInstallUrl(userId: string) {
  const appSlug = process.env.GITHUB_APP_SLUG ?? "actionpin"
  const installUrl = new URL(
    `https://github.com/apps/${appSlug}/installations/new`
  )

  installUrl.searchParams.set(
    "state",
    encodeGitHubInstallState({
      returnOrigin: getAppOrigin(),
      userId,
    })
  )
  return installUrl.toString()
}

export default async function ConnectPage() {
  const session = await requirePageSession("/connect")
  const installUrl = buildGitHubInstallUrl(session.user.id)

  return (
    <main className="min-h-svh bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <AppBrand href="/" priority />
        <section className="mt-14 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Connect GitHub
            </p>
            <h1 className="mt-4 text-4xl font-semibold">
              Install the GitHub App
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
              action pin needs repository metadata, workflow contents, checks,
              and pull request access to scan GitHub Actions, open reviewable
              fix PRs, and post workflow security guardrails in pull requests.
              Permissions stay scoped to the accounts and repositories you
              select.
            </p>
            <Button
              asChild
              size="lg"
              className="mt-8 bg-primary text-primary-foreground hover:bg-primary/80"
            >
              <a href={installUrl}>
                <ProviderLogo provider="github" className="dark:invert-0" />
                Install GitHub App
              </a>
            </Button>
          </div>
          <div className="rounded-md border border-border bg-card p-4">
            {[
              "Repository contents: read/write for fix branches",
              "Pull requests: read/write for remediation PRs",
              "Actions: read for workflow discovery",
              "Checks: read/write for pull request guardrails",
              "Metadata: read for repository sync",
            ].map((item) => (
              <div
                key={item}
                className="flex gap-2 border-b border-border py-3 text-sm last:border-b-0"
              >
                <CheckCircle2 className="mt-0.5 size-4 text-primary" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
