"use client"

import { usePathname, useRouter } from "next/navigation"
import {
  Activity,
  BadgeDollarSign,
  BookOpenCheck,
  Gauge,
  ListChecks,
  Settings2,
} from "lucide-react"
import type { ReactNode } from "react"

import { signOut } from "@/lib/auth-client"
import { useShellQuery } from "@/lib/api-client"
import DashboardShell, {
  type ShellNavItem,
} from "@/components/shadcn-space/blocks/dashboard-shell-03/app-sidebar"

const navItems: ShellNavItem[] = [
  { label: "Overview", isSection: true },
  {
    href: "/dashboard",
    title: "Workspace",
    icon: Gauge,
  },
  { label: "Security", isSection: true },
  {
    href: "/repositories",
    title: "Repositories",
    description: "Review connected repos and queue workflow scans.",
    icon: BookOpenCheck,
  },
  {
    href: "/findings",
    title: "Findings",
    description: "Triage risky workflows and track remediation.",
    icon: ListChecks,
  },
  {
    href: "/policies",
    title: "Policies",
    description: "Tune hardening rules and enforcement.",
    icon: Settings2,
  },
  { label: "Operations", isSection: true },
  {
    href: "/billing",
    title: "Billing",
    description: "Manage plan details, usage, and payment state.",
    icon: BadgeDollarSign,
  },
  {
    href: "/activity",
    title: "Activity",
    description: "See recent scans, fixes, and repository events.",
    icon: Activity,
  },
]

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data: shellData } = useShellQuery()
  const activeItem =
    navItems.find((item) => isRouteActive(pathname, item.href)) ??
    navItems.find((item) => item.href === "/dashboard") ??
    navItems[0]!
  const userName = shellData?.user.name ?? "action pin user"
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
    <DashboardShell
      activeItem={activeItem}
      billingStatus={shellData?.organization.billingStatus ?? "none"}
      items={navItems}
      onSignOut={handleSignOut}
      plan={shellData?.organization.plan ?? "free"}
      showInstallApp={showInstallApp}
      userAvatarUrl={userAvatarUrl ?? undefined}
      userEmail={userEmail}
      userInitials={userInitials}
      userName={userName}
    >
      <div className="mx-auto flex w-full max-w-[1420px] flex-1 flex-col px-4 py-5 md:px-6 md:py-6">
        {children}
      </div>
    </DashboardShell>
  )
}

function getInitials(name: string, email: string) {
  const nameParts = name.trim().split(/\s+/).filter(Boolean)

  if (nameParts.length >= 2) {
    return `${nameParts[0]![0]}${nameParts[1]![0]}`.toUpperCase()
  }

  const source = nameParts[0] ?? email
  return source.slice(0, 2).toUpperCase() || "AP"
}

function isRouteActive(pathname: string, href?: string) {
  if (!href) {
    return false
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}
