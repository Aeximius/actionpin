const reasons = [
  {
    title: "Built for small teams",
    body: "action pin is for teams that need safer GitHub Actions workflows without standing up a full DevSecOps program or buying a broad enterprise platform first.",
  },
  {
    title: "Fix-oriented by design",
    body: "The goal is not another passive dashboard. The goal is to explain the issue, open safe pull requests, and help teams merge workflow hardening changes quickly.",
  },
  {
    title: "GitHub-native rollout",
    body: "Install one GitHub App, review findings in context, and keep guardrails inside pull requests where engineers already work.",
  },
]

export default function Testimonial() {
  return (
    <section className="overflow-hidden">
      <div className="mx-auto w-full max-w-7xl px-4">
        <div className="border-x border-border px-8 py-4 sm:py-10 lg:px-12 lg:py-16">
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
            Why Teams Adopt action pin
          </p>
          <h2 className="mt-4 text-3xl font-medium text-foreground sm:text-4xl md:text-5xl">
            Focused workflow security that engineers will actually use.
          </h2>
        </div>
      </div>
      <div className="mx-auto h-full w-full max-w-7xl px-4">
        <div className="grid border border-border md:grid-cols-3">
          {reasons.map((reason) => (
            <article
              key={reason.title}
              className="border-b border-border p-6 md:border-r md:border-b-0 md:p-10 last:border-r-0"
            >
              <h3 className="text-2xl font-medium text-foreground">
                {reason.title}
              </h3>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                {reason.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
