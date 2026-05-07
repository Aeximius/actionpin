import Link from "next/link"
import { ArrowRight, CheckCircle2, GitPullRequestArrow } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { AppBrand } from "./components/app-brand"
import { ProviderLogo } from "./components/provider-logo"

const severityPreview = [
  { label: "critical", count: "OIDC", detail: "Secret exposure checks" },
  { label: "high", count: "SHA", detail: "Mutable action tags" },
  { label: "medium", count: "PERM", detail: "Token scope drift" },
  { label: "low", count: "POL", detail: "Policy hygiene" },
]

const findingPreview = [
  {
    title: "Pin third-party actions to immutable SHAs",
    filePath: ".github/workflows/release.yml",
  },
  {
    title: "Split privileged PR automation from untrusted code",
    filePath: ".github/workflows/triage.yml",
  },
]

const repositoryPreview = [
  { label: "Scan", detail: "Workflow inventory" },
  { label: "Explain", detail: "Rule-level findings" },
  { label: "Fix", detail: "Reviewable PRs" },
]

export default function Page() {
  return (
    <main className="min-h-svh bg-background text-foreground">
      <section className="mx-auto grid min-h-svh max-w-7xl gap-8 px-4 py-5 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <div className="flex flex-col justify-between">
          <nav className="flex items-center justify-between">
            <AppBrand href="/" priority />
            <Button
              asChild
              variant="outline"
              className="border-border bg-transparent"
            >
              <Link href="/dashboard" prefetch={false}>
                Dashboard
              </Link>
            </Button>
          </nav>

          <div className="py-16 lg:py-0">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              GitHub Actions hardening
            </p>
            <h1 className="mt-5 max-w-xl text-5xl leading-[1.02] font-semibold tracking-normal text-foreground sm:text-6xl">
              ActionPin
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
              Install one GitHub App to scan workflows, explain security risks,
              open deterministic remediation PRs, and block unsafe workflow
              changes before merge.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="bg-primary text-primary-foreground hover:bg-primary/80"
              >
                <Link href="/connect" prefetch={false}>
                  <ProviderLogo provider="github" className="dark:invert-0" />
                  Install GitHub App
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-border bg-transparent"
              >
                <Link href="/findings" prefetch={false}>
                  View findings
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-3 border-t border-border pt-5 text-sm text-muted-foreground sm:grid-cols-3">
            {["High-signal rules", "Reviewable fix PRs", "PR guardrails"].map(
              (item) => (
                <div key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-primary" />
                  {item}
                </div>
              )
            )}
          </div>
        </div>

        <div className="grid content-end gap-4 pb-4 lg:pb-0">
          <div className="rounded-md border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">
                  Security posture
                </p>
                <p className="font-semibold">Live after GitHub App install</p>
              </div>
              <span className="rounded bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
                real-time
              </span>
            </div>
            <div className="grid border-b border-border sm:grid-cols-4">
              {severityPreview.map((item) => (
                <div
                  key={item.label}
                  className="border-r border-border p-4 last:border-r-0"
                >
                  <p className="text-2xl font-semibold">{item.count}</p>
                  <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
            <div className="divide-y divide-border">
              {findingPreview.map((finding) => (
                <div
                  key={finding.title}
                  className="flex gap-3 px-4 py-3 text-sm"
                >
                  <GitPullRequestArrow className="mt-1 size-4 text-destructive" />
                  <div>
                    <p className="font-medium">{finding.title}</p>
                    <p className="text-muted-foreground">{finding.filePath}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {repositoryPreview.map((item) => (
              <div
                key={item.label}
                className="rounded-md border border-border bg-card p-4"
              >
                <p className="truncate text-sm font-medium">{item.detail}</p>
                <p className="mt-2 text-2xl font-semibold">{item.label}</p>
                <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                  workflow hardening
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
