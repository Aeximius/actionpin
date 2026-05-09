"use client"

import type { LucideIcon } from "lucide-react"
import type * as React from "react"
import type { BillingPlan, BillingStatus } from "@workspace/types"

import { AppBrand } from "@/app/components/app-brand"
import CTA from "@/components/shadcn-space/blocks/cta-01/cta"
import { NavMain } from "@/components/shadcn-space/blocks/dashboard-shell-03/nav-main"
import { SiteHeader } from "@/components/shadcn-space/blocks/dashboard-shell-03/site-header"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarRail,
  SidebarProvider,
} from "@workspace/ui/components/sidebar"

export type ShellNavItem = {
  description?: string
  href?: string
  icon?: LucideIcon
  isSection?: boolean
  label?: string
  title?: string
}

type DashboardShellProps = {
  activeItem: ShellNavItem
  billingStatus: BillingStatus
  children: React.ReactNode
  items: ShellNavItem[]
  onSignOut: () => Promise<void>
  plan: BillingPlan
  showInstallApp: boolean
  userAvatarUrl?: string
  userEmail: string
  userInitials: string
  userName: string
}

export default function DashboardShell({
  activeItem,
  billingStatus,
  children,
  items,
  onSignOut,
  plan,
  showInstallApp,
  userAvatarUrl,
  userEmail,
  userInitials,
  userName,
}: DashboardShellProps) {
  const shouldShowUpgradeCard = !showInstallApp && plan !== "enterprise"
  const shouldShowFooterCard = showInstallApp || shouldShowUpgradeCard

  return (
    <SidebarProvider>
      <Sidebar
        className="border-r-0 bg-transparent py-4 pl-4 group-data-[collapsible=icon]:px-2"
        collapsible="icon"
        variant="inset"
      >
        <SidebarHeader className="px-3 pt-1 pb-4 group-data-[collapsible=icon]:px-2">
          <AppBrand
            className="min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-background/95 px-2.5 py-2 shadow-sm group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            collapsedImageClassName="size-7"
            collapsedImageSrc="/logos/actionpin_symbol.svg"
            href="/dashboard"
            imageClassName="h-7"
            priority
            showText={false}
            textClassName="truncate text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden"
          />
        </SidebarHeader>

        <SidebarContent className="gap-0 px-3 pb-3 group-data-[collapsible=icon]:px-2">
          <NavMain items={items} />
        </SidebarContent>

        <SidebarFooter className="px-3 pt-0 group-data-[collapsible=icon]:px-2">
          {shouldShowFooterCard ? (
            <CTA
              className="group-data-[collapsible=icon]:hidden"
              ctaHref={showInstallApp ? "/connect" : "/billing"}
              ctaLabel={showInstallApp ? "Connect GitHub" : "Upgrade"}
              description={
                showInstallApp
                  ? "Install the GitHub app to unlock scans, findings, and remediation PRs."
                  : "Move to a higher plan for more repositories, continuous scans, and stronger support."
              }
              eyebrow={showInstallApp ? "Setup" : undefined}
              title={showInstallApp ? "Finish GitHub setup" : "Upgrade plan"}
            />
          ) : null}
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-h-svh bg-muted/20">
        <div className="flex min-h-svh flex-col bg-[radial-gradient(circle_at_top,_rgba(246,180,67,0.10),transparent_32%)] dark:bg-[radial-gradient(circle_at_top,_rgba(246,180,67,0.12),transparent_26%)]">
          <header className="sticky top-0 z-50 rounded-t-xl border-b border-border/70 bg-background/85 backdrop-blur">
            <div className="px-4 py-3 md:px-6">
              <SiteHeader
                billingStatus={billingStatus}
                onSignOut={onSignOut}
                plan={plan}
                showInstallApp={showInstallApp}
                title={activeItem.title ?? "Workspace"}
                userAvatarUrl={userAvatarUrl}
                userEmail={userEmail}
                userInitials={userInitials}
                userName={userName}
              />
            </div>
          </header>
          <main className="flex flex-1 flex-col">{children}</main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
