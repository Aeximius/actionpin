"use client"
import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuContent,
} from "@/components/ui/navigation-menu"
import { Button } from "@/components/ui/button"
import { useState, useEffect, useCallback } from "react"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet"
import { Menu, X } from "lucide-react"
import Link from "next/link"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { useSession } from "@/lib/auth-client"
import { usePathname } from "next/navigation"
import NavbarBrand from "@/components/layout/navbar-brand"
import { getNavbarPrimaryAction } from "@/components/layout/navbar-auth"

export type NavigationItem = {
  name: string
  href: string
  description?: string
}

export type NavigationSection = {
  name: string
  href: string
  isActive?: boolean
  items?: NavigationItem[]
}

interface NavbarProps {
  navigationData: NavigationSection[]
}
const Navbar = ({ navigationData }: NavbarProps) => {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<string>(pathname)
  const primaryAction = getNavbarPrimaryAction(Boolean(session?.user))

  const handleScroll = useCallback(() => {
    if (pathname === "/" && window.scrollY < 100) {
      setActiveSection("/")
    }
  }, [pathname])

  const handleResize = useCallback(() => {
    if (window.innerWidth >= 768) setIsOpen(false)
  }, [])

  const isLinkActive = useCallback(
    (href: string) => {
      if (href === activeSection) return true
      // Handle cases where href might be "/#section" but activeSection is "#section" or vice-versa
      const cleanHref = href.startsWith("/") ? href : `/${href}`
      const cleanActive = activeSection.startsWith("/")
        ? activeSection
        : `/${activeSection}`
      return cleanHref === cleanActive
    },
    [activeSection]
  )

  useEffect(() => {
    if (pathname === "/") {
      const hash = window.location.hash
      if (hash) {
        setActiveSection(`/${hash}`)
        const id = hash.replace("#", "")
        // Use a slightly longer delay and requestAnimationFrame for better reliability
        setTimeout(() => {
          const element = document.getElementById(id)
          if (element) {
            element.scrollIntoView({ behavior: "smooth" })
          }
        }, 200)
      } else {
        setActiveSection("/")
      }
    } else {
      setActiveSection(pathname)
    }
  }, [pathname])

  useEffect(() => {
    if (pathname !== "/") return

    window.addEventListener("scroll", handleScroll)
    window.addEventListener("resize", handleResize)

    const sections = navigationData
      .map((item: NavigationSection) =>
        item.items
          ? [item.href, ...item.items.map((i: NavigationItem) => i.href)]
          : [item.href]
      )
      .flat()
      .filter((href: string) => href.includes("#"))
      .map((href: string) => href.split("#")[1])
      .filter((id): id is string => Boolean(id))

    const observerOptions = {
      root: null,
      rootMargin: "-20% 0px -70% 0px",
      threshold: 0,
    }

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(
            entry.target.id === "/" ? "/" : `/#${entry.target.id}`
          )
        }
      })
    }

    const observer = new IntersectionObserver(observerCallback, observerOptions)

    sections.forEach((id: string) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })

    return () => {
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("resize", handleResize)
      observer.disconnect()
    }
  }, [handleScroll, handleResize, navigationData, pathname])
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background backdrop-blur-2xl">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 lg:px-8 xl:px-16">
        <nav className="flex items-center justify-between">
          <Link href="/" prefetch={false}>
            <NavbarBrand svgClassName="h-9 w-auto" />
          </Link>
          <NavigationMenu className="max-lg:hidden">
            <NavigationMenuList className="gap-8">
              {navigationData.map((navItem) => (
                <NavigationMenuItem key={navItem.name}>
                  {navItem.items ? (
                    <>
                      <NavigationMenuTrigger
                        nativeButton={false}
                        render={<Link href={navItem.href} prefetch={false} />}
                        className={cn(
                          "p-0 text-base font-normal text-foreground hover:bg-transparent! hover:text-theme-primary focus:bg-transparent! data-[state=open]:bg-transparent! data-active:bg-transparent!",
                          (isLinkActive(navItem.href) ||
                            navItem.items?.some((i) => isLinkActive(i.href))) &&
                            "text-theme-primary"
                        )}
                      >
                        {navItem.name}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent>
                        <ul>
                          {navItem.items.map((item) => (
                            <li key={item.name}>
                              <NavigationMenuLink
                                render={
                                  <Link href={item.href} prefetch={false} />
                                }
                                className={cn(
                                  "block space-y-1 rounded-md p-3 leading-none no-underline transition-colors outline-none select-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
                                  isLinkActive(item.href) &&
                                    "bg-accent text-theme-primary"
                                )}
                              >
                                <div className="text-sm leading-none font-medium">
                                  {item.name}
                                </div>
                              </NavigationMenuLink>
                            </li>
                          ))}
                        </ul>
                      </NavigationMenuContent>
                    </>
                  ) : (
                    <NavigationMenuLink
                      render={<Link href={navItem.href} prefetch={false} />}
                      className={cn(
                        "p-0 text-base font-normal text-foreground hover:bg-transparent hover:text-theme-primary focus:bg-transparent data-[state=open]:bg-transparent data-active:bg-transparent",
                        isLinkActive(navItem.href) && "text-theme-primary"
                      )}
                    >
                      {navItem.name}
                    </NavigationMenuLink>
                  )}
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
          <div className="flex items-center gap-2 max-lg:hidden">
            <ThemeToggle />
            <div className="relative inline-flex h-fit w-fit overflow-hidden rounded-xl p-px">
              <span className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-md">
                <span className="absolute -inset-full animate-spin bg-[conic-gradient(from_0deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)] animation-duration-[4s]" />
                <span className="absolute -inset-full animate-spin bg-[conic-gradient(from_180deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)] animation-duration-[4s]" />
              </span>
              <Button
                nativeButton={false}
                render={<Link href={primaryAction.href} prefetch={false} />}
                variant={"outline"}
                className="relative z-1 h-auto cursor-pointer rounded-xl px-6 py-3 outline dark:bg-background dark:hover:bg-muted"
              >
                {primaryAction.label}
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border">
                  <Menu size={16} className="cursor-pointer text-foreground" />
                  <span className="sr-only">Menu</span>
                </div>
              </SheetTrigger>
              <SheetContent
                showCloseButton={false}
                side="right"
                className="w-full border-l-0 p-0 sm:w-96"
              >
                <div className="flex items-center justify-between px-4 pt-5 pb-2">
                  <Link href="/" prefetch={false}>
                    <NavbarBrand svgClassName="h-9 w-auto" />
                  </Link>
                  <SheetClose>
                    <div className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border">
                      <X
                        size={16}
                        className="shrink-0 cursor-pointer text-foreground"
                      />
                    </div>
                  </SheetClose>
                </div>

                <div className="flex flex-col gap-5 overflow-y-auto px-6 pb-6">
                  <div className="flex flex-col gap-8">
                    <SheetTitle className="sr-only">Menu</SheetTitle>
                    <NavigationMenu
                      orientation="vertical"
                      className="flex-none items-start"
                    >
                      <NavigationMenuList className="flex flex-col items-start gap-3">
                        {navigationData.map((item) => (
                          <NavigationMenuItem key={item.name}>
                            {item.items ? (
                              <div className="flex flex-col gap-2">
                                <div className="text-xl font-medium text-foreground">
                                  {item.name}
                                </div>
                                <div className="mt-1 flex flex-col gap-2 border-l border-border pl-4">
                                  {item.items.map((subItem) => (
                                    <NavigationMenuLink
                                      key={subItem.name}
                                      render={
                                        <Link
                                          href={subItem.href}
                                          prefetch={false}
                                        />
                                      }
                                      className={cn(
                                        "p-0 text-lg font-normal text-muted-foreground hover:bg-transparent hover:text-theme-primary focus:bg-transparent data-[state=open]:bg-transparent data-active:bg-transparent",
                                        isLinkActive(subItem.href) &&
                                          "text-theme-primary"
                                      )}
                                    >
                                      {subItem.name}
                                    </NavigationMenuLink>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <NavigationMenuLink
                                render={
                                  <Link href={item.href} prefetch={false} />
                                }
                                className={cn(
                                  "p-0 text-xl font-medium text-foreground hover:bg-transparent hover:text-theme-primary focus:bg-transparent data-[state=open]:bg-transparent data-active:bg-transparent",
                                  isLinkActive(item.href) &&
                                    "text-theme-primary"
                                )}
                              >
                                {item.name}
                              </NavigationMenuLink>
                            )}
                          </NavigationMenuItem>
                        ))}
                      </NavigationMenuList>
                    </NavigationMenu>
                  </div>
                  <Button
                    nativeButton={false}
                    render={
                      <Link href={primaryAction.href} prefetch={false} />
                    }
                    onClick={() => setIsOpen(false)}
                    className="w-full cursor-pointer gap-2 rounded-lg px-5 hover:bg-primary/80 sm:w-fit"
                  >
                    {primaryAction.label}
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </div>
    </header>
  )
}

export default Navbar
