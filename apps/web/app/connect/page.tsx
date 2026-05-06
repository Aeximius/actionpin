import Link from "next/link"
import { CheckCircle2, GitBranch, ShieldCheck } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

export default function ConnectPage() {
  return (
    <main className="min-h-svh bg-[#f6f5f0] px-4 py-6 text-[#20241f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-8 place-items-center rounded-md bg-[#1f3d2b] text-[#e9f7a4]">
            <ShieldCheck className="size-4" />
          </span>
          ActionPin
        </Link>
        <section className="mt-14 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#66705f]">
              Connect GitHub
            </p>
            <h1 className="mt-4 text-4xl font-semibold">Install the GitHub App</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-[#5f675b]">
              ActionPin needs repository metadata, workflow contents, checks, and
              pull request access to scan workflows and open reviewable fix PRs.
              Permissions stay scoped to the selected accounts and repositories.
            </p>
            <Button asChild size="lg" className="mt-8 bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
              <Link href="/onboarding" prefetch={false}>
                <GitBranch className="size-4" />
                Install GitHub App
              </Link>
            </Button>
          </div>
          <div className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-4">
            {[
              "Repository contents: read/write for fix branches",
              "Pull requests: read/write for remediation PRs",
              "Actions: read for workflow discovery",
              "Checks: read/write for PR guardrails",
              "Metadata: read for repository sync",
            ].map((item) => (
              <div key={item} className="flex gap-2 border-b border-[#ece9dd] py-3 text-sm last:border-b-0">
                <CheckCircle2 className="mt-0.5 size-4 text-[#5b6f2d]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
