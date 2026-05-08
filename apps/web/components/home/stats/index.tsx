"use client";

import { motion } from "motion/react";
import { Area, AreaChart } from "recharts";
import { ChartConfig, ChartContainer } from "@/components/ui/chart";
import NumberTicker from "@/components/shared/number-ticker";

const aboutusData = [
    {
        title: "Generated last month",
        value: 56000,
        prefix: "$",
    },
    {
        title: "Company size",
        value: 6000,
        prefix: "+",
    },
    {
        title: "Trusted by people",
        value: 80,
        suffix: "M+",
    },
];

const chartData = [
    { x: 0, y: 14 },
    { x: 1, y: 18 },
    { x: 2, y: 24 },
    { x: 3, y: 32 },
    { x: 4, y: 45 },
    { x: 5, y: 62 },
    { x: 6, y: 85 },
    { x: 7, y: 115 },
    { x: 8, y: 155 },
];


const chartConfig = {
    y: {
        label: "Growth",
        color: "var(--theme-primary)",
    },
} satisfies ChartConfig;

const AboutUs07 = () => {
    return (
        <section id="about" className="overflow-hidden bg-background scroll-mt-16">
            <div className="max-w-7xl mx-auto px-4">
                <div className="border border-b-0 border-border">
                    {/* Header */}
                    <div className="py-4 sm:py-10 lg:py-20 px-8 lg:px-12 border-b border-border">
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground"
                        >Trusted{" "}
                            <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                                by millions
                            </span>
                        </motion.h2>
                    </div>

                    {/* Stats Grid - 3 Columns */}
                    <div className="grid grid-cols-1 lg:grid-cols-3">
                        {aboutusData.map((item, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                className="p-8 lg:p-12 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-border last:border-r-0"
                            >
                                <NumberTicker
                                    end={item.value}
                                    prefix={item.prefix}
                                    suffix={item.suffix}
                                    className="text-4xl lg:text-5xl font-semibold text-foreground tracking-tight"
                                />
                                <span className="text-muted-foreground text-lg">
                                    {item.title}
                                </span>
                            </motion.div>
                        ))}
                    </div>

                    {/* Content Grid - 2 Columns */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-border">
                        {/* Downloads Box */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.3 }}
                            className="p-8 lg:p-12 border-b lg:border-b-0 lg:border-r border-border gap-4 flex flex-col justify-between lg:min-h-80"
                        >
                            <span className="text-muted-foreground text-lg">
                                Total downloads
                            </span>
                            <NumberTicker end={8574560000} duration={4} className="text-foreground font-medium lg:text-5xl sm:text-4xl text-3xl" />
                        </motion.div>

                        {/* Growth Chart Box */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.4 }}
                            className="relative p-8 lg:p-12 flex flex-col sm:justify-between gap-8 min-h-80 overflow-hidden"
                        >
                            <span className="text-muted-foreground text-lg relative z-10">
                                Growth since last year
                            </span>
                            {/* Chart Container */}
                            <div className="absolute inset-0 top-0 -right-1 h-[70%] w-full pointer-events-none">
                                <ChartContainer config={chartConfig} className="h-full w-full">
                                    <AreaChart
                                        data={chartData}
                                        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                                    >
                                        <defs>
                                            <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                                                <stop offset="0%" stopColor="var(--theme-primary)" stopOpacity={0} />
                                                <stop offset="20%" stopColor="var(--theme-primary)" stopOpacity={1} />
                                                <stop offset="100%" stopColor="var(--theme-primary)" stopOpacity={1} />
                                            </linearGradient>
                                            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="var(--theme-primary)" stopOpacity={0.4} />
                                                <stop offset="100%" stopColor="var(--theme-primary)" stopOpacity={0} />
                                            </linearGradient>
                                            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                                                <feGaussianBlur stdDeviation="12" result="blur" />
                                                <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                            </filter>
                                        </defs>
                                        <Area
                                            type="natural"
                                            dataKey="y"
                                            stroke="url(#strokeGradient)"
                                            strokeWidth={1}
                                            fill="url(#chartGradient)"
                                            style={{ filter: "url(#glow)" }}
                                            animationDuration={2000}
                                        />
                                    </AreaChart>
                                </ChartContainer>
                            </div>

                            {/* Bottom stats in chart box */}
                            <div className="flex sm:flex-row flex-col justify-between sm:items-end items-start sm:gap-0 gap-6 relative z-10 w-full">
                                <div className="flex items-end gap-3">
                                    <NumberTicker end={5} suffix="x" className="text-4xl font-semibold text-foreground tracking-tight leading-none" />
                                    <span className="text-sm text-muted-foreground tracking-widest leading-none mb-1">
                                        growth from last year
                                    </span>
                                </div>
                                <div className="flex items-end gap-3">
                                    <NumberTicker end={15} suffix="x" className="text-4xl font-semibold text-foreground tracking-tight" />
                                    <span className="text-sm text-muted-foreground tracking-widest leading-none mb-1">
                                        Expected
                                    </span>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default AboutUs07;