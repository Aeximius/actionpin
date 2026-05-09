const capabilityCards = [
  {
    value: "8",
    label: "core workflow security rule families",
  },
  {
    value: "2",
    label: "deterministic auto-fixes live in the product today",
  },
  {
    value: "1",
    label: "GitHub App install to start scanning repositories",
  },
]

const workflowOutcomes = [
  "Pin third-party actions to full SHAs when the fix is deterministic.",
  "Tighten overbroad GITHUB_TOKEN permissions and add explicit defaults.",
  "Review risky pull_request_target, secret exposure, and privileged job patterns.",
  "Block unsafe workflow changes before they merge through GitHub-native checks.",
]

const Stats = () => {
  return (
    <section className="overflow-hidden bg-background">
      <div className="mx-auto max-w-7xl px-4">
        <div className="border border-b-0 border-border">
          <div className="border-b border-border px-8 py-4 sm:py-10 lg:px-12 lg:py-16">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              What action pin actually does
            </p>
            <h2 className="mt-4 text-3xl font-medium tracking-tight text-foreground sm:text-4xl md:text-5xl">
              Workflow hardening, not generic platform sprawl.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3">
            {capabilityCards.map((item) => (
              <div
                key={item.label}
                className="border-b border-border p-8 lg:border-b-0 lg:border-r lg:p-12 last:border-r-0"
              >
                <p className="text-4xl font-semibold tracking-tight text-foreground lg:text-5xl">
                  {item.value}
                </p>
                <p className="mt-3 max-w-xs text-base text-muted-foreground">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 border-t border-border lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border-b border-border p-8 lg:border-b-0 lg:border-r lg:p-12">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Best Fit
              </p>
              <h3 className="mt-4 text-2xl font-semibold text-foreground sm:text-3xl">
                Small engineering teams using GitHub Actions for CI, releases,
                deploys, or repo automation.
              </h3>
              <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
                action pin is built for teams that need safer workflows,
                reviewable fixes, and clear guardrails without staffing a full
                AppSec function.
              </p>
            </div>
            <div className="p-8 lg:p-12">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                What you can enforce
              </p>
              <div className="mt-5 grid gap-4">
                {workflowOutcomes.map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-border/70 bg-card/80 p-4 text-sm leading-6 text-foreground shadow-sm"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Stats
