"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  BadgeDollarSign,
  BookOpenCheck,
  Gauge,
  ListChecks,
  Settings2,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { AppBrand } from "./app-brand"
import { ProviderLogo } from "./provider-logo"
import { SignOutButton } from "./sign-out-button"
import { ThemeToggle } from "./theme-toggle"

const navItems = [
  { href: "/dashboard", label: "Overview", icon: Gauge },
  { href: "/repositories", label: "Repos", icon: BookOpenCheck },
  { href: "/findings", label: "Findings", icon: ListChecks },
  { href: "/policies", label: "Policies", icon: Settings2 },
  { href: "/billing", label: "Billing", icon: BadgeDollarSign },
  { href: "/activity", label: "Activity", icon: Activity },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const activeItem =
    navItems.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? navItems[0]!

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar px-3 py-4 text-sidebar-foreground lg:block">
        <AppBrand href="/" className="px-2" />

        <nav className="mt-6 space-y-6">
          <div>
            <p className="px-2 text-xs font-medium text-muted-foreground">
              Workspace
            </p>
            <div className="mt-2 grid gap-1">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`)

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    className={cn(
                      "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      isActive &&
                        "bg-sidebar-accent text-sidebar-accent-foreground"
                    )}
                  >
                    <item.icon className="size-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          <div>
            <p className="px-2 text-xs font-medium text-muted-foreground">
              Actions
            </p>
            <div className="mt-2 grid gap-2">
              <Button asChild className="w-full justify-start">
                <Link href="/connect" prefetch={false}>
                  <ProviderLogo provider="github" className="dark:invert-0" />
                  Install App
                </Link>
              </Button>
              <SignOutButton />
            </div>
          </div>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 border-b bg-card">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <AppBrand href="/" className="lg:hidden" />
              <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
                <Link
                  href="/dashboard"
                  prefetch={false}
                  className="hover:text-foreground"
                >
                  Home
                </Link>
                <span>/</span>
                <span className="text-foreground">{activeItem.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <Button asChild variant="ghost" size="icon" className="size-9.5">
                <Link href="/billing" prefetch={false} aria-label="Account">
                  <span className="grid size-9 place-items-center rounded-md bg-primary/10 text-sm font-semibold text-primary">
                    AP
                  </span>
                </Link>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto size-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <nav className="mb-5 grid gap-1 rounded-md border bg-card p-2 lg:hidden">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                  activeItem.href === item.href && "bg-muted text-foreground"
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          {children}
        </main>

        <footer className="border-t">
          <div className="mx-auto flex size-full max-w-7xl items-center justify-between gap-3 px-4 py-3 text-muted-foreground max-sm:flex-col sm:gap-6 sm:px-6">
            <p className="text-sm text-balance max-sm:text-center">
              ©{new Date().getFullYear()}{" "}
              <span className="text-primary">ActionPin</span>
            </p>
            <div className="flex items-center gap-5 text-sm">
              <Link
                href="/policies"
                prefetch={false}
                className="hover:text-foreground"
              >
                Policies
              </Link>
              <Link
                href="/activity"
                prefetch={false}
                className="hover:text-foreground"
              >
                Activity
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
