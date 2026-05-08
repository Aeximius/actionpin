"use client";

import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const CTA06 = () => {
    return (
        <section className="overflow-hidden">
            <div className="max-w-7xl mx-auto px-4">
                <div className="border-x border-b border-border bg-[url(/images/cta-06-bg.webp)] bg-no-repeat bg-cover w-full h-auto">
                    <div className="relative px-6 py-24 sm:py-40 lg:px-8 text-center overflow-hidden">
                        <div className="max-w-4xl mx-auto flex flex-col items-center gap-6">
                            <motion.h2
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, ease: "easeOut" }}
                                className="text-3xl sm:text-4xl md:text-6xl font-medium text-white"
                            >
                                We building{" "}
                                <span className="bg-[linear-gradient(90deg,white_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                                    future of AI
                                </span>
                            </motion.h2>
                            <motion.p
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
                                className="text-lg text-muted-foreground max-w-2xl leading-relaxed"
                            >
                                Design decisions don't happen in isolation. Lovart unifies color, layout, and voice into a cohesive brand world, built to scale.
                            </motion.p>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: 0.2 }}
                            >
                                <div className="w-fit h-fit relative inline-flex overflow-hidden p-px rounded-xl">
                                    <span className="absolute inset-0 rounded-md pointer-events-none overflow-hidden z-0">
                                        <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_0deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)]" />
                                        <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_180deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)]" />
                                    </span>
                                    <Button variant={"outline"} nativeButton={false} render={<Link href="#contact" />} className="h-auto px-6 py-3 outline cursor-pointer dark:bg-background dark:hover:bg-muted hover:bg-muted rounded-xl relative z-1">
                                        Get started
                                    </Button>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default CTA06;
