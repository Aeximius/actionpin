import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  GitPullRequestArrow,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { findings, orgSummary, repositories } from "./lib/demo-data"

export default function Page() {
  return (
    <main className="min-h-svh bg-[#f6f5f0] text-[#20241f]">
      <section className="mx-auto grid min-h-svh max-w-7xl gap-8 px-4 py-5 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <div className="flex flex-col justify-between">
          <nav className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid size-8 place-items-center rounded-md bg-[#1f3d2b] text-[#e9f7a4]">
                <ShieldCheck className="size-4" />
              </span>
              ActionPin
            </Link>
            <Button asChild variant="outline" className="border-[#c9c4b2] bg-transparent">
              <Link href="/dashboard" prefetch={false}>Dashboard</Link>
            </Button>
          </nav>

          <div className="py-16 lg:py-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#66705f]">
              GitHub Actions hardening
            </p>
            <h1 className="mt-5 max-w-xl text-5xl font-semibold leading-[1.02] tracking-normal text-[#20241f] sm:text-6xl">
              ActionPin
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-[#4f584d]">
              Install one GitHub App to scan workflows, explain security risks,
              open deterministic remediation PRs, and block unsafe workflow
              changes before merge.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
                <Link href="/connect" prefetch={false}>
                  <GitBranch className="size-4" />
                  Install GitHub App
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-[#c9c4b2] bg-transparent">
                <Link href="/findings" prefetch={false}>
                  View findings
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-3 border-t border-[#d8d5c8] pt-5 text-sm text-[#4f584d] sm:grid-cols-3">
            {["High-signal rules", "Reviewable fix PRs", "PR guardrails"].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-[#5b6f2d]" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="grid content-end gap-4 pb-4 lg:pb-0">
          <div className="rounded-md border border-[#d8d5c8] bg-[#fffdf6]">
            <div className="flex items-center justify-between border-b border-[#d8d5c8] px-4 py-3">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#66705f]">
                  Org posture
                </p>
                <p className="font-semibold">{orgSummary.displayName}</p>
              </div>
              <span className="rounded bg-[#1f3d2b] px-2 py-1 text-xs font-medium text-[#e9f7a4]">
                score {orgSummary.riskScore}
              </span>
            </div>
            <div className="grid border-b border-[#d8d5c8] sm:grid-cols-4">
              {Object.entries(orgSummary.findingsBySeverity).map(([severity, count]) => (
                <div key={severity} className="border-r border-[#ece9dd] p-4 last:border-r-0">
                  <p className="text-2xl font-semibold">{count}</p>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#66705f]">
                    {severity}
                  </p>
                </div>
              ))}
            </div>
            <div className="divide-y divide-[#ece9dd]">
              {findings.slice(0, 2).map((finding) => (
                <div key={finding.fingerprint} className="flex gap-3 px-4 py-3 text-sm">
                  <GitPullRequestArrow className="mt-1 size-4 text-[#7b2f18]" />
                  <div>
                    <p className="font-medium">{finding.title}</p>
                    <p className="text-[#66705f]">{finding.filePath}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {repositories.map((repo) => (
              <div key={repo.id} className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-4">
                <p className="truncate text-sm font-medium">{repo.fullName}</p>
                <p className="mt-2 text-2xl font-semibold">{repo.riskScore}</p>
                <p className="text-xs uppercase tracking-[0.14em] text-[#66705f]">
                  repo score
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
