"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Activity,
  BadgeDollarSign,
  BookOpenCheck,
  Gauge,
  ListChecks,
  LifeBuoy,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
} from "lucide-react"
import * as React from "react"

import { signOut } from "@/lib/auth-client"
import { useShellQuery } from "@/lib/api-client"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"

import { AppBrand } from "./app-brand"
import { ProviderLogo } from "./provider-logo"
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
  const router = useRouter()
  const { data: shellData } = useShellQuery()
  const [isNavigationOpen, setIsNavigationOpen] = React.useState(true)
  const activeItem =
    navItems.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? navItems[0]!
  const userName = shellData?.user.name ?? "ActionPin user"
  const userEmail = shellData?.user.email ?? ""
  const userAvatarUrl = shellData?.user.avatarUrl
  const userInitials = getInitials(userName, userEmail)
  const showInstallApp = shellData ? !shellData.hasActiveInstallation : false

  async function handleSignOut() {
    await signOut()
    router.push("/sign-in")
    router.refresh()
  }

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <aside
        aria-hidden={!isNavigationOpen}
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border bg-sidebar py-4 text-sidebar-foreground transition-[width,padding] lg:block",
          isNavigationOpen
            ? "w-64 px-3"
            : "w-0 overflow-hidden border-r-0 px-0"
        )}
      >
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

          {showInstallApp ? (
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
              </div>
            </div>
          ) : null}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 border-b bg-card">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-2 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <Button
                aria-label={
                  isNavigationOpen ? "Collapse side menu" : "Expand side menu"
                }
                onClick={() =>
                  setIsNavigationOpen(
                    (currentIsNavigationOpen) => !currentIsNavigationOpen
                  )
                }
                size="icon"
                type="button"
                variant="ghost"
              >
                {isNavigationOpen ? (
                  <PanelLeftClose className="size-4" />
                ) : (
                  <PanelLeftOpen className="size-4" />
                )}
              </Button>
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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    aria-label="Account menu"
                    className="size-9.5"
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <Avatar className="size-9 rounded-full">
                      {userAvatarUrl ? (
                        <AvatarImage alt={userName} src={userAvatarUrl} />
                      ) : null}
                      <AvatarFallback>{userInitials}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72">
                  <DropdownMenuLabel className="grid gap-1">
                    <span className="truncate">{userName}</span>
                    {userEmail ? (
                      <span className="truncate text-xs font-normal text-muted-foreground">
                        {userEmail}
                      </span>
                    ) : null}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <div className="grid gap-1 px-2 py-1.5 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between gap-3">
                      <span>Plan</span>
                      <span className="font-medium text-foreground">
                        {shellData?.organization.plan ?? "free"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Status</span>
                      <span className="font-medium text-foreground">
                        {shellData?.organization.billingStatus ?? "none"}
                      </span>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/billing" prefetch={false}>
                      <BadgeDollarSign className="size-4" />
                      Billing
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="mailto:support@actionpin.dev">
                      <LifeBuoy className="size-4" />
                      Support
                    </a>
                  </DropdownMenuItem>
                  {showInstallApp ? (
                    <DropdownMenuItem asChild>
                      <Link href="/connect" prefetch={false}>
                        <ProviderLogo
                          provider="github"
                          className="dark:invert-0"
                        />
                        Install App
                      </Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="size-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="mx-auto size-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <nav
            className={cn(
              "mb-5 gap-1 rounded-md border bg-card p-2 lg:hidden",
              isNavigationOpen ? "grid" : "hidden"
            )}
          >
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

function getInitials(name: string, email: string) {
  const nameParts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (nameParts.length >= 2) {
    return `${nameParts[0]![0]}${nameParts[1]![0]}`.toUpperCase()
  }

  const source = nameParts[0] ?? email
  return source.slice(0, 2).toUpperCase() || "AP"
}
