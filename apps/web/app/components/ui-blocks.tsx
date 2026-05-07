import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

export function PageHeader({
  title,
  eyebrow,
  description,
  action,
}: {
  title: string
  eyebrow: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-foreground sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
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
    <div className="rounded-md border bg-card p-4 text-card-foreground">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </p>
        <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="size-4" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  )
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-sm px-1.5 py-1 text-xs font-medium capitalize",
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
