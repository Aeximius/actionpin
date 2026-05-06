import Link from "next/link"
import { CheckCircle2, Loader2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

const steps = [
  { label: "GitHub installation received", status: "done" },
  { label: "Repositories synced", status: "done" },
  { label: "Initial scans queued", status: "done" },
  { label: "Workflow findings loading", status: "running" },
]

export default function OnboardingPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-[#f6f5f0] px-4 text-[#20241f]">
      <section className="w-full max-w-2xl rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#66705f]">
          First scan
        </p>
        <h1 className="mt-3 text-3xl font-semibold">ActionPin is preparing your workspace</h1>
        <div className="mt-6 divide-y divide-[#ece9dd]">
          {steps.map((step) => (
            <div key={step.label} className="flex items-center justify-between py-3 text-sm">
              <span>{step.label}</span>
              {step.status === "done" ? (
                <CheckCircle2 className="size-4 text-[#5b6f2d]" />
              ) : (
                <Loader2 className="size-4 animate-spin text-[#7b2f18]" />
              )}
            </div>
          ))}
        </div>
        <Button asChild className="mt-6 bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
          <Link href="/dashboard" prefetch={false}>Open overview</Link>
        </Button>
      </section>
    </main>
  )
}
