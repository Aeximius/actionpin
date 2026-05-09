"use client"

import Link from "next/link"

import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"

const pricingData = [
  {
    planName: "Free",
    usage: "Public repositories",
    planPrice: "$0",
    features: [
      "1 public repository",
      "On-demand workflow scans",
      "Core GitHub Actions security checks",
    ],
  },
  {
    planName: "Starter",
    usage: "Small private-repo teams",
    planPrice: "$39",
    features: [
      "Up to 3 private repositories",
      "Daily workflow scans",
      "Pull request guardrails",
    ],
  },
  {
    planName: "Team",
    usage: "Growing engineering teams",
    planPrice: "$99",
    features: [
      "Up to 10 private repositories",
      "Continuous scans after workflow changes",
      "Reviewable fix PRs and AI remediation plans",
    ],
  },
]

const Pricing = () => {
  return (
    <section id="pricing" className="scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4">
        <div className="border-x border-border">
          <div className="px-8 py-4 sm:py-10 lg:px-12 lg:py-16">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Pricing
            </p>
            <h2 className="mt-4 text-3xl font-medium sm:text-4xl md:text-5xl">
              Install first, then upgrade when private repos need guardrails.
            </h2>
            <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Start by installing the GitHub App on a public repository. Your
              account is created from GitHub, your first scan starts, and paid
              plans unlock private-repo scanning, PR guardrails, and reviewable
              remediation as your team grows.
            </p>
          </div>
          <div className="grid border-t border-border md:grid-cols-3">
            {pricingData.map((plan) => (
              <div
                key={plan.planName}
                className="border-b border-border p-6 md:border-r md:border-b-0 md:p-10 last:border-r-0"
              >
                <p className="text-sm font-medium text-muted-foreground">
                  {plan.usage}
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-foreground">
                  {plan.planName}
                </h3>
                <div className="mt-6 flex items-end gap-1">
                  <span className="text-4xl font-semibold text-foreground">
                    {plan.planPrice}
                  </span>
                  {plan.planPrice !== "$0" ? (
                    <span className="pb-1 text-sm text-muted-foreground">
                      / month
                    </span>
                  ) : null}
                </div>
                <ul className="mt-6 grid gap-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-3 leading-6">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  nativeButton={false}
                  render={<Link href={plan.planName === "Free" ? "/install" : "/pricing"} prefetch={false} />}
                  className="mt-8 h-auto rounded-lg px-6 py-3 hover:bg-primary/80"
                >
                  {plan.planName === "Free" ? "Install free" : "See full pricing"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Pricing
