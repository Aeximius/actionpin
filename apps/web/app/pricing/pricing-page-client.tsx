"use client"

import { useSearchParams } from "next/navigation"
import { ArrowRight, CheckCircle2 } from "lucide-react"
import * as React from "react"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Label } from "@workspace/ui/components/label"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

import type { PricingInterval, PricingPlan } from "./pricing-config"

export function PricingPageClient({ plans }: { plans: PricingPlan[] }) {
  const searchParams = useSearchParams()
  const [interval, setInterval] = React.useState<PricingInterval>("monthly")
  const isAnnual = interval === "annual"
  const checkoutUnavailable = searchParams.get("checkout") === "unavailable"

  return (
    <>
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <h1 className="max-w-2xl text-4xl leading-tight font-semibold text-foreground sm:text-5xl">
          Pricing for GitHub Actions security scanning and hardening
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
          Start with a public repository, then add private-repo scanning,
          workflow guardrails, and reviewable remediation as your team grows.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Label
            htmlFor="billing-interval"
            className={cn(
              "text-sm text-muted-foreground",
              !isAnnual && "text-foreground"
            )}
          >
            Billed monthly
          </Label>
          <Switch
            id="billing-interval"
            checked={isAnnual}
            onCheckedChange={(checked) =>
              setInterval(checked ? "annual" : "monthly")
            }
            aria-label="Toggle annual billing"
          />
          <Label
            htmlFor="billing-interval"
            className={cn(
              "text-sm text-muted-foreground",
              isAnnual && "text-foreground"
            )}
          >
            Billed annually
          </Label>
          <span className="inline-flex rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
            Save 20%
          </span>
        </div>

        {checkoutUnavailable ? (
          <div className="mt-5 rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground shadow-sm">
            Checkout is not configured for this plan yet. Contact action pin or
            try again later.
          </div>
        ) : null}
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <PricingCard key={plan.id} interval={interval} plan={plan} />
        ))}
      </div>
    </>
  )
}

function PricingCard({
  interval,
  plan,
}: {
  interval: PricingInterval
  plan: PricingPlan
}) {
  const price = plan.prices[interval]
  const isContactPlan = Boolean(plan.contactHref)
  const ctaHref = plan.contactHref ?? price.checkoutHref

  return (
    <Card
      className={cn(
        "flex min-h-full flex-col overflow-hidden rounded-xl bg-card/80 shadow-xl supports-[backdrop-filter]:bg-card/55 supports-[backdrop-filter]:backdrop-blur-md",
        plan.isBestValue && "border-primary shadow-md shadow-primary/10"
      )}
    >
      <CardHeader className="flex min-h-72 flex-col">
        <div className="flex items-start justify-between gap-4">
          <PlanMark squareCount={plan.squareCount} />
          <span
            className={cn(
              "inline-flex rounded-md px-2 py-1 text-xs font-medium",
              plan.isBestValue
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}
          >
            {plan.label}
          </span>
        </div>
        <div className="mt-5 min-h-28">
          <CardTitle className="text-2xl">{plan.name}</CardTitle>
          <CardDescription className="mt-3">{plan.description}</CardDescription>
        </div>
        <div className="mt-auto pt-7">
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-semibold tracking-normal">
              {price.displayAmount}
            </span>
            {!isContactPlan ? (
              <span className="text-sm font-medium text-muted-foreground">
                {price.periodLabel}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{price.note}</p>
        </div>
      </CardHeader>

      <CardContent className="border-t border-border pt-5">
        <p className="text-sm font-semibold">{plan.name} includes:</p>
        <ul className="mt-5 grid gap-3 text-sm">
          {plan.features.map((feature) => (
            <li key={feature} className="flex gap-3 leading-6">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="mt-auto">
        <PricingCta
          href={ctaHref}
          isContactPlan={isContactPlan}
          planName={plan.name}
        />
      </CardFooter>
    </Card>
  )
}

function PricingCta({
  href,
  isContactPlan,
  planName,
}: {
  href: string
  isContactPlan: boolean
  planName: string
}) {
  const label = isContactPlan
    ? "Contact us"
    : planName === "Free"
      ? "Start free"
      : "Choose plan"
  const className = "w-full"
  const variant = isContactPlan ? "outline" : "default"
  const children = (
    <>
      {label}
      <ArrowRight className="size-4" />
    </>
  )

  if (href.startsWith("mailto:")) {
    return (
      <Button asChild className={className} size="app" variant={variant}>
        <a href={href}>{children}</a>
      </Button>
    )
  }

  const checkoutAction = getCheckoutAction(href)

  return (
    <form action={checkoutAction.href} method="post" className={className}>
      <input type="hidden" name="plan" value={checkoutAction.plan} />
      <input type="hidden" name="interval" value={checkoutAction.interval} />
      <Button className={className} size="app" type="submit" variant={variant}>
        {children}
      </Button>
    </form>
  )
}

function getCheckoutAction(href: string) {
  const [, queryString = ""] = href.split("?")
  const params = new URLSearchParams(queryString)

  return {
    href,
    interval: params.get("interval") ?? "",
    plan: params.get("plan") ?? "",
  }
}

function PlanMark({ squareCount }: { squareCount: 1 | 2 | 3 | 4 }) {
  const cells = Array.from({ length: squareCount }, (_, index) => index)

  return (
    <div className="flex size-12 items-center justify-center rounded-md border border-primary/30 bg-primary text-primary-foreground shadow-sm">
      <div
        className={cn(
          "grid size-6 gap-1",
          squareCount === 1 && "place-items-center",
          squareCount === 2 && "grid-cols-2 grid-rows-2",
          squareCount === 3 && "grid-cols-2 grid-rows-2",
          squareCount === 4 && "grid-cols-2 grid-rows-2"
        )}
      >
        {cells.map((cellIndex) => (
          <span
            key={cellIndex}
            className={cn(
              "size-2.5 rounded-[2px] bg-primary-foreground",
              squareCount === 1 && "size-3",
              squareCount === 2 &&
                (cellIndex === 0
                  ? "col-start-1 row-start-1"
                  : "col-start-2 row-start-2"),
              squareCount === 3 && cellIndex === 2 && "col-start-1 row-start-2",
              squareCount === 4 && "size-2.5"
            )}
          />
        ))}
      </div>
    </div>
  )
}
