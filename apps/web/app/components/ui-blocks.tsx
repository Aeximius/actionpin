import Link from "next/link"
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
    <header className="flex flex-col gap-4 border-b border-[#d8d5c8] pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#66705f]">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#20241f] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#5f675b]">{description}</p>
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
    <div className="rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#66705f]">
          {label}
        </p>
        <Icon className="size-4 text-[#5b6f2d]" />
      </div>
      <p className="mt-3 text-3xl font-semibold text-[#20241f]">{value}</p>
      <p className="mt-1 text-sm text-[#66705f]">{detail}</p>
    </div>
  )
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded px-2 py-1 text-xs font-medium",
        severity === "critical" && "bg-[#3b1d1b] text-[#ffd7d2]",
        severity === "high" && "bg-[#7b2f18] text-[#ffe4d6]",
        severity === "medium" && "bg-[#705a18] text-[#fff0b8]",
        severity === "low" && "bg-[#dfe8c1] text-[#3a4b1c]"
      )}
    >
      {severity}
    </span>
  )
}

export function DataTable({
  children,
  columns,
}: {
  children: React.ReactNode
  columns: string[]
}) {
  return (
    <div className="overflow-hidden rounded-md border border-[#d8d5c8] bg-[#fffdf6]">
      <div
        className="grid border-b border-[#d8d5c8] bg-[#efede4] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#66705f]"
        style={{ gridTemplateColumns: columns.join(" ") }}
      >
        {columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      {children}
    </div>
  )
}

export function TableRow({
  href,
  children,
  columns,
}: {
  href?: string
  children: React.ReactNode
  columns: string[]
}) {
  const className =
    "grid items-center gap-3 border-b border-[#ece9dd] px-4 py-3 text-sm last:border-b-0 hover:bg-[#f7f3e7]"
  const style = { gridTemplateColumns: columns.join(" ") }

  if (href) {
    return (
      <Link href={href} className={className} style={style}>
        {children}
      </Link>
    )
  }

  return (
    <div className={className} style={style}>
      {children}
    </div>
  )
}
