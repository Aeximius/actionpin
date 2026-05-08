"use client";
import Logo from "@/assets/logo/logo";
import { cn } from "@/lib/utils";
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger, NavigationMenuContent } from "@/components/ui/navigation-menu";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetClose } from "@/components/ui/sheet";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { ThemeColorPicker } from "@/components/shared/theme-color-picker";
import { usePathname } from "next/navigation";

export type NavigationItem = {
    name: string;
    href: string;
    description?: string;
};

export type NavigationSection = {
    name: string;
    href: string;
    isActive?: boolean;
    items?: NavigationItem[];
};

interface NavbarProps {
    navigationData: NavigationSection[];
}
const Navbar = ({ navigationData }: NavbarProps) => {
    const pathname = usePathname();
    const [sticky, setSticky] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [activeSection, setActiveSection] = useState<string>(pathname);

    const handleScroll = useCallback(() => {
        setSticky(window.scrollY >= 40);
        if (pathname === "/" && window.scrollY < 100) {
            setActiveSection("/");
        }
    }, [pathname]);

    const handleResize = useCallback(() => {
        if (window.innerWidth >= 768) setIsOpen(false);
    }, []);

    const isLinkActive = useCallback((href: string) => {
        if (href === activeSection) return true;
        // Handle cases where href might be "/#section" but activeSection is "#section" or vice-versa
        const cleanHref = href.startsWith("/") ? href : `/${href}`;
        const cleanActive = activeSection.startsWith("/") ? activeSection : `/${activeSection}`;
        return cleanHref === cleanActive;
    }, [activeSection]);

    useEffect(() => {
        if (pathname === "/") {
            const hash = window.location.hash;
            if (hash) {
                setActiveSection(`/${hash}`);
                const id = hash.replace("#", "");
                // Use a slightly longer delay and requestAnimationFrame for better reliability
                setTimeout(() => {
                    const element = document.getElementById(id);
                    if (element) {
                        element.scrollIntoView({ behavior: "smooth" });
                    }
                }, 200);
            } else {
                setActiveSection("/");
            }
        } else {
            setActiveSection(pathname);
        }
    }, [pathname]);

    useEffect(() => {
        if (pathname !== "/") return;

        window.addEventListener("scroll", handleScroll);
        window.addEventListener("resize", handleResize);

        const sections = navigationData
            .map((item: NavigationSection) => (item.items ? [item.href, ...item.items.map((i: NavigationItem) => i.href)] : [item.href]))
            .flat()
            .filter((href: string) => href.includes("#"))
            .map((href: string) => href.split("#")[1])
            .filter((id): id is string => Boolean(id));

        const observerOptions = {
            root: null,
            rootMargin: '-20% 0px -70% 0px',
            threshold: 0,
        };

        const observerCallback = (entries: IntersectionObserverEntry[]) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveSection(entry.target.id === "/" ? "/" : `/#${entry.target.id}`);
                }
            });
        };

        const observer = new IntersectionObserver(observerCallback, observerOptions);

        sections.forEach((id: string) => {
            const element = document.getElementById(id);
            if (element) observer.observe(element);
        });

        return () => {
            window.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleResize);
            observer.disconnect();
        };
    }, [handleScroll, handleResize, navigationData, pathname]);
    return (
        <header className="sticky top-0 z-40 bg-background backdrop-blur-2xl border-b border-border">
            <div className="max-w-7xl mx-auto xl:px-16 lg:px-8 px-4 py-4 w-full">
                <nav className="flex items-center justify-between">
                    <Link href="/" prefetch={false}>
                        <Logo />
                    </Link>
                    <NavigationMenu className="max-lg:hidden">
                        <NavigationMenuList className="gap-8">
                            {navigationData.map((navItem) => (
                                <NavigationMenuItem key={navItem.name}>
                                    {navItem.items ? (
                                        <>
                                            <NavigationMenuTrigger nativeButton={false} render={<Link href={navItem.href} prefetch={false} />} className={cn(
                                                "p-0 text-base text-foreground hover:text-theme-primary font-normal hover:bg-transparent! focus:bg-transparent! data-active:bg-transparent! data-[state=open]:bg-transparent!",
                                                (isLinkActive(navItem.href) || navItem.items?.some(i => isLinkActive(i.href))) && "text-theme-primary"
                                            )}>
                                                {navItem.name}
                                            </NavigationMenuTrigger>
                                            <NavigationMenuContent>
                                                <ul>
                                                    {navItem.items.map((item) => (
                                                        <li key={item.name}>
                                                            <NavigationMenuLink
                                                                render={<Link href={item.href} prefetch={false} />}
                                                                className={cn(
                                                                    "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
                                                                    isLinkActive(item.href) && "text-theme-primary bg-accent"
                                                                )}
                                                            >
                                                                <div className="text-sm font-medium leading-none">{item.name}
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
                                                "p-0 text-base text-foreground hover:text-theme-primary font-normal hover:bg-transparent focus:bg-transparent data-active:bg-transparent data-[state=open]:bg-transparent",
                                                isLinkActive(navItem.href) && "text-theme-primary",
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
                        <ThemeColorPicker />
                        <ThemeToggle />
                        <div className="w-fit h-fit relative inline-flex overflow-hidden p-px rounded-xl">
                            <span className="absolute inset-0 rounded-md pointer-events-none overflow-hidden z-0">
                                <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_0deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)]" />
                                <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_180deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)]" />
                            </span>
                            <Button nativeButton={false} render={<Link href="/#contact" />} variant={"outline"} className="h-auto px-6 py-3 outline cursor-pointer rounded-xl dark:bg-background dark:hover:bg-muted relative z-1">
                                Get started
                            </Button>
                        </div>
                    </div>
                    <div className="lg:hidden flex items-center gap-2">
                        <ThemeColorPicker />
                        <ThemeToggle />
                        <Sheet open={isOpen} onOpenChange={setIsOpen}>
                            <SheetTrigger>
                                <div className="w-9 h-9 flex items-center justify-center border rounded-lg">
                                    <Menu size={16} className="text-foreground cursor-pointer" />
                                    <span className="sr-only">Menu</span>
                                </div>
                            </SheetTrigger>
                            <SheetContent
                                showCloseButton={false}
                                side="right"
                                className="w-full sm:w-96 p-0 border-l-0"
                            >
                                <div className="flex items-center justify-between px-4 pt-5 pb-2">
                                    <Link href="/" prefetch={false}>
                                        <Logo className="gap-2" />
                                    </Link>
                                    <SheetClose>
                                        <div className="w-9 h-9 flex items-center justify-center border rounded-lg cursor-pointer">
                                            <X size={16} className="shrink-0 text-foreground cursor-pointer" />
                                        </div>
                                    </SheetClose>
                                </div>

                                <div className="flex flex-col gap-5 px-6 pb-6 overflow-y-auto">
                                    <div className="flex flex-col gap-8">
                                        <SheetTitle className="sr-only">Menu</SheetTitle>
                                        <NavigationMenu
                                            orientation="vertical"
                                            className="items-start flex-none"
                                        >
                                            <NavigationMenuList className="flex flex-col items-start gap-3">
                                                {navigationData.map((item) => (
                                                    <NavigationMenuItem key={item.name}>
                                                        {item.items ? (
                                                            <div className="flex flex-col gap-2">
                                                                <div className="text-xl font-medium text-foreground">{item.name}</div>
                                                                <div className="flex flex-col gap-2 pl-4 border-l border-border mt-1">
                                                                    {item.items.map((subItem) => (
                                                                        <NavigationMenuLink
                                                                            key={subItem.name}
                                                                            render={<Link href={subItem.href} prefetch={false} />}
                                                                            className={cn(
                                                                                "p-0 text-lg font-normal text-muted-foreground hover:text-theme-primary hover:bg-transparent focus:bg-transparent data-active:bg-transparent data-[state=open]:bg-transparent",
                                                                                isLinkActive(subItem.href) && "text-theme-primary"
                                                                            )}
                                                                        >
                                                                            {subItem.name}
                                                                        </NavigationMenuLink>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <NavigationMenuLink
                                                                render={<Link href={item.href} prefetch={false} />}
                                                                className={cn(
                                                                    "p-0 text-xl font-medium text-foreground hover:text-theme-primary hover:bg-transparent focus:bg-transparent data-active:bg-transparent data-[state=open]:bg-transparent",
                                                                    isLinkActive(item.href) && "text-theme-primary",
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
                                        render={<Link href="/#contact" />}
                                        className="gap-2 px-5 rounded-lg w-full sm:w-fit cursor-pointer hover:bg-primary/80"
                                    >
                                        Get Started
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
