import Link from "next/link"
import { BadgeDollarSign, LifeBuoy, LogOut, PlugZap } from "lucide-react"
import type { BillingStatus, BillingPlan } from "@workspace/types"

import { formatBillingStatus } from "@/app/lib/billing-status"
import { ThemeToggle } from "@/app/components/theme-toggle"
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
import { SidebarTrigger } from "@workspace/ui/components/sidebar"

type SiteHeaderProps = {
  billingStatus: BillingStatus
  onSignOut: () => Promise<void>
  plan: BillingPlan
  showInstallApp: boolean
  title: string
  userAvatarUrl?: string
  userEmail: string
  userInitials: string
  userName: string
}

export function SiteHeader({
  billingStatus,
  onSignOut,
  plan,
  showInstallApp,
  title,
  userAvatarUrl,
  userEmail,
  userInitials,
  userName,
}: SiteHeaderProps) {
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <SidebarTrigger className="-ml-1" />
        <div className="hidden h-5 w-px bg-border md:block" />
        <span className="truncate text-sm font-medium text-foreground">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {showInstallApp ? (
          <Button
            asChild
            size="sm"
            className="hidden rounded-full sm:inline-flex"
          >
            <Link href="/connect" prefetch={false}>
              <PlugZap className="size-3.5" />
              Connect GitHub
            </Link>
          </Button>
        ) : null}

        <ThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label="Open account menu"
              className="h-10 rounded-full border border-border/70 bg-background/80 px-2.5 hover:bg-muted"
              size="sm"
              type="button"
              variant="ghost"
            >
              <Avatar className="size-7 rounded-full">
                {userAvatarUrl ? (
                  <AvatarImage alt={userName} src={userAvatarUrl} />
                ) : null}
                <AvatarFallback>{userInitials}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-32 truncate text-sm lg:inline-block">
                {userName}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 rounded-2xl">
            <DropdownMenuLabel className="grid gap-1 px-3 py-2.5">
              <span className="truncate">{userName}</span>
              {userEmail ? (
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {userEmail}
                </span>
              ) : null}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="grid gap-2 px-3 py-2 text-xs text-muted-foreground">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-2.5 py-2">
                <span>Plan</span>
                <span className="font-medium text-foreground capitalize">
                  {plan}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-2.5 py-2">
                <span>Status</span>
                <span className="font-medium text-foreground capitalize">
                  {formatBillingStatus(billingStatus)}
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
                  <PlugZap className="size-4" />
                  Connect GitHub
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onSignOut} variant="destructive">
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
