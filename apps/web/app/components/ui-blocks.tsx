import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 pb-5 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </header>
  )
}

export function MetricTile({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: LucideIcon
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 p-4 text-card-foreground shadow-sm backdrop-blur">
      <div className="flex items-center justify-between">
        <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          {label}
        </p>
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
          <Icon className="size-4" />
        </div>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  )
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize",
        severity === "critical" && "bg-destructive/15 text-destructive",
        severity === "high" && "bg-destructive/10 text-destructive",
        severity === "medium" && "bg-primary/10 text-primary",
        severity === "low" && "bg-muted text-muted-foreground"
      )}
    >
      {severity}
    </span>
  )
}

export function RemediationBadge({
  autofixSupported,
  fixMode,
}: {
  autofixSupported: boolean
  fixMode: string
}) {
  const label = autofixSupported
    ? "Auto-fix ready"
    : fixMode === "assisted"
      ? "Guided fix"
      : "Manual review"

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        autofixSupported && "bg-emerald-500/10 text-emerald-700",
        !autofixSupported &&
          fixMode === "assisted" &&
          "bg-primary/10 text-primary",
        !autofixSupported &&
          fixMode !== "assisted" &&
          "bg-muted text-muted-foreground"
      )}
    >
      {label}
    </span>
  )
}
