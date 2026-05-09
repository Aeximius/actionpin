"use client";

import { useRef, useState } from "react";
import { motion, useInView, AnimatePresence } from "motion/react";
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRight, Cpu, HardDrive, LayoutGrid, RefreshCw, Server } from "lucide-react"
import Image from "next/image";
import Link from "next/link";

const tabData = [
    {
        icon: Cpu,
        title: "SHA Pinning",
        image: "/images/platform/hero-sha-pinning.webp",
    },
    {
        icon: LayoutGrid,
        title: "Permissions",
        image: "/images/platform/hero-permissions.webp",
    },
    {
        icon: RefreshCw,
        title: "PR Events",
        image: "/images/platform/hero-pr-events.webp",
    },
    {
        icon: Server,
        title: "Third-Party Actions",
        image: "/images/platform/hero-third-party-actions.webp",
    },
    {
        icon: HardDrive,
        title: "Fix PRs",
        image: "/images/platform/hero-fix-prs.webp",
    }
];

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.12,
            delayChildren: 0.2,
        },
    },
} as const;

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.8,
            ease: [0.21, 0.47, 0.32, 0.98],
        },
    },
} as const;

const HeroSection = () => {
    const [activeTab, setActiveTab] = useState(0);
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const activeTabTitle = tabData[activeTab]?.title ?? tabData[0]?.title ?? "";

    const handleTabChange = (value: string) => {
        const index = tabData.findIndex((tab) => tab.title === value);
        if (index !== -1) {
            setActiveTab(index);
        }
    };

    const AUTO_PLAY_DURATION = 5000;
    return (
        <section ref={sectionRef}>
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate={isInView ? "visible" : "hidden"}
                className="max-w-7xl mx-auto w-full px-4"
            >
                <div className="border-x border-border">
                    <motion.div variants={itemVariants} className="flex flex-col items-center gap-3 sm:gap-6 py-8 sm:py-11 md:py-20 max-w-2xl mx-auto text-center">
                        <Badge variant={"outline"} className="h-auto rounded-full text-sm px-3 py-1 bg-muted/40">
                            Read the latest guide on <Link className="flex items-center gap-1 text-theme-primary/60 hover:text-theme-primary" href="/blogs/blog_1"><strong>GitHub Actions security</strong>
                                <ArrowRight size={16} className="" /></Link>
                        </Badge>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-medium">
                            Find risky{" "}
                            <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                                GitHub Actions before they merge
                            </span>
                        </h1>
                        <p className="text-lg font-normal text-muted-foreground">
                            Install the GitHub App, choose a repository, and action pin
                            creates your workspace from GitHub while it scans for SHA pinning
                            gaps, overbroad token permissions, <code>pull_request_target</code>{" "}
                            risk, and other workflow security issues.
                        </p>
                        <div className="flex items-center gap-3 flex-wrap justify-center">
                            <div className="w-fit h-fit relative inline-flex overflow-hidden p-px rounded-xl">
                                <span className="absolute inset-0 rounded-md pointer-events-none overflow-hidden z-0">
                                    <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_0deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)]" />
                                    <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_180deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)]" />
                                </span>
                                <Button nativeButton={false} render={<Link href="/install" />} variant={"outline"} className="h-auto px-6 py-3 outline cursor-pointer dark:bg-background dark:hover:bg-muted rounded-xl relative z-1">
                                    Install the GitHub App
                                </Button>
                            </div>
                            <Button nativeButton={false} render={<Link href="/blogs/blog_6" />} className="px-6 py-3 h-auto rounded-lg hover:bg-primary/80 cursor-pointer">
                                Read the checklist
                            </Button>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            No separate signup step. GitHub installation creates your action pin
                            account and starts the first repository sync.
                        </p>
                    </motion.div>
                    <div>
                        <Tabs
                            value={activeTabTitle}
                            onValueChange={handleTabChange}
                            className="w-full h-auto gap-0"
                        >
                            <TabsList className="p-0 w-full bg-transparent h-auto! border-y border-border rounded-none overflow-x-auto overflow-y-hidden no-scrollbar justify-normal!">
                                {tabData?.map((value, key) => {
                                    const isActive = activeTab === key;
                                    return (
                                        <TabsTrigger
                                            key={key}
                                            value={value?.title}
                                            className="relative flex-1 shrink-0 min-w-max whitespace-nowrap px-4 py-5 sm:py-7 sm:px-10 h-auto text-sm sm:text-base flex items-center justify-center gap-2 sm:gap-3 [&_svg:not([class*='size-'])]:size-4 sm:[&_svg:not([class*='size-'])]:size-5 border-0 border-r border-border last:border-r-0 rounded-none dark:bg-transparent text-foreground/70 data-[state=active]:text-foreground hover:text-foreground/90 cursor-pointer transition-colors overflow-hidden"
                                        >
                                            {isActive && (
                                                <>
                                                    <motion.div
                                                        layoutId="activeTabBackground"
                                                        className="absolute inset-0 bg-muted/50 dark:bg-muted/20 -z-10"
                                                        transition={{
                                                            type: "tween",
                                                            ease: [0.22, 1, 0.36, 1],
                                                            duration: 0.4
                                                        }}
                                                    />
                                                    <motion.div
                                                        key={`progress-${key}`}
                                                        className="absolute top-0 left-0 right-0 h-0.5 bg-foreground z-10"
                                                        initial={{ width: "0%" }}
                                                        animate={{ width: "100%" }}
                                                        transition={{
                                                            duration: AUTO_PLAY_DURATION / 1000,
                                                            ease: "linear"
                                                        }}
                                                        onAnimationComplete={() => {
                                                            setActiveTab((prev) => (prev + 1) % tabData.length);
                                                        }}
                                                    />
                                                </>
                                            )}
                                            <value.icon size={20} className={isActive ? "text-foreground" : "text-muted-foreground"} />
                                            <span className="max-sm:hidden font-medium">{value?.title}</span>
                                        </TabsTrigger>
                                    )
                                })}
                            </TabsList>
                            <div className="relative w-auto overflow-hidden">
                                <AnimatePresence mode="popLayout" initial={false}>
                                    {tabData.map((tab, index) => (
                                        activeTab === index && (
                                            <motion.div
                                                key={index}
                                                initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
                                                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                                                exit={{ opacity: 0, y: -10, filter: "blur(8px)" }}
                                                transition={{
                                                    duration: 0.4,
                                                    ease: [0.4, 0, 0.2, 1]
                                                }}
                                                className="w-full h-auto"
                                            >
                                                <TabsContent
                                                    value={tab.title}
                                                    className="p-0 m-0 outline-none w-full h-auto"
                                                >
                                                    <div className="relative pt-5 px-5 sm:pt-14 sm:px-14 bg-[url('/images/hero-img-bg.webp')] bg-no-repeat w-full h-auto">
                                                        <Image
                                                            src={tab.image}
                                                            alt={tab.title}
                                                            className="w-full h-auto rounded-xl shadow-2xl"
                                                            width={2320}
                                                            height={1124}
                                                            unoptimized
                                                        />
                                                        <div className="absolute bottom-0 left-0 w-full h-16 md:h-20 lg:h-52 bg-[linear-gradient(180deg,rgba(3,7,18,0)_0%,#030712_90.13%)]" />
                                                    </div>
                                                </TabsContent>
                                            </motion.div>
                                        )
                                    ))}
                                </AnimatePresence>
                            </div>
                        </Tabs>
                    </div>
                </div>
            </motion.div>
        </section>
    )
}

export default HeroSection
