"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import type { ShellNavItem } from "@/components/shadcn-space/blocks/dashboard-shell-03/app-sidebar"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

export function NavMain({ items }: { items: ShellNavItem[] }) {
  const pathname = usePathname()

  return (
    <>
      {items.map((item) => {
        if (item.isSection && item.label) {
          return (
            <SidebarGroup key={item.label} className="p-0 pt-6 first:pt-0">
              <SidebarGroupLabel className="px-1 text-[0.68rem] font-semibold tracking-[0.22em] text-sidebar-foreground/55 uppercase">
                {item.label}
              </SidebarGroupLabel>
            </SidebarGroup>
          )
        }

        if (!item.href || !item.title) {
          return null
        }

        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`)

        return (
          <SidebarGroup key={item.href} className="p-0 pt-1">
            <SidebarMenu className="gap-1.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  className="h-10 rounded-xl px-3 text-[0.95rem] font-medium group-data-[collapsible=icon]:mx-auto"
                  isActive={isActive}
                >
                  <Link href={item.href} prefetch={false}>
                    {item.icon ? <item.icon className="size-4" /> : null}
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )
      })}
    </>
  )
}
