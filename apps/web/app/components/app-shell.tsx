import Link from "next/link"
import {
  Activity,
  BadgeDollarSign,
  BookOpenCheck,
  GitBranch,
  Gauge,
  ListChecks,
  Settings2,
  ShieldCheck,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { SignOutButton } from "./sign-out-button"

const navItems = [
  { href: "/dashboard", label: "Overview", icon: Gauge },
  { href: "/repositories", label: "Repos", icon: BookOpenCheck },
  { href: "/findings", label: "Findings", icon: ListChecks },
  { href: "/policies", label: "Policies", icon: Settings2 },
  { href: "/billing", label: "Billing", icon: BadgeDollarSign },
  { href: "/activity", label: "Activity", icon: Activity },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-svh bg-[#f6f5f0] text-[#20241f]">
      <div className="grid min-h-svh lg:grid-cols-[240px_1fr]">
        <aside className="border-r border-[#d8d5c8] bg-[#efede4] px-4 py-5">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-md bg-[#1f3d2b] text-[#e9f7a4]">
              <ShieldCheck className="size-4" />
            </span>
            ActionPin
          </Link>
          <nav className="mt-8 grid gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className="flex h-9 items-center gap-2 rounded-md px-2 text-sm text-[#4f584d] hover:bg-[#e2dfd2] hover:text-[#20241f]"
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <Button asChild className="mt-8 w-full bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]">
            <Link href="/connect" prefetch={false}>
              <GitBranch className="size-4" />
              Install App
            </Link>
          </Button>
          <SignOutButton />
        </aside>
        <section className="min-w-0 px-4 py-5 sm:px-6 lg:px-8">{children}</section>
      </div>
    </main>
  )
}
