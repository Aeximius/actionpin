const workflowUseCases = [
  "CI pipelines",
  "Deploy workflows",
  "Release automation",
  "Repository bots",
  "Open source maintenance",
]

export default function LogoCloud() {
  return (
    <section>
      <div className="mx-auto max-w-7xl px-4">
        <div className="border-x border-border">
          <div className="px-8 py-4 sm:py-10 lg:px-12 lg:py-16">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Built For GitHub-Native Teams
              </p>
              <h2 className="mt-4 text-3xl font-medium sm:text-4xl md:text-5xl">
                Use action pin anywhere GitHub Actions touches production.
              </h2>
              <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
                action pin is designed for teams that rely on GitHub Actions for
                CI, deploys, releases, and repository automation but do not want
                a heavyweight security platform just to harden workflow YAML.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 border-y border-border md:grid-cols-5">
            {workflowUseCases.map((item) => (
              <div
                key={item}
                className="flex min-h-28 items-center justify-center border-r border-b border-border px-4 text-center text-sm font-medium text-foreground md:min-h-32 md:text-base [&:nth-child(2n)]:border-r-0 md:[&:nth-child(2n)]:border-r md:[&:last-child]:border-r-0"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
