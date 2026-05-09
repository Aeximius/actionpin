"use client"

import Link from "next/link"
import { motion } from "motion/react"

import { Button } from "@/components/ui/button"

const steps = [
  {
    title: "Install the GitHub App",
    description:
      "Choose the repositories you want to protect. action pin uses the GitHub install to create or sign in to your workspace automatically.",
  },
  {
    title: "Scan workflow YAML",
    description:
      "action pin analyzes workflow files for SHA pinning, token permissions, risky triggers, secret exposure patterns, and other high-signal issues.",
  },
  {
    title: "Review fixes and block regressions",
    description:
      "Open deterministic fix PRs for safe changes and fail pull requests that introduce blocked workflow patterns.",
  },
]

const Working = () => {
  return (
    <section>
      <div className="mx-auto w-full max-w-7xl px-4">
        <div className="border-x border-border">
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="px-8 py-4 sm:py-10 lg:px-12 lg:py-16"
          >
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              How It Works
            </p>
            <h2 className="mt-4 text-3xl font-medium sm:text-4xl md:text-5xl">
              Start from GitHub installation, not another signup form.
            </h2>
          </motion.div>
          <motion.div
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.1,
                },
              },
            }}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            className="grid grid-cols-1 border-t border-border lg:grid-cols-3"
          >
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                variants={{
                  hidden: { opacity: 0, y: 30, filter: "blur(4px)" },
                  show: { opacity: 1, y: 0, filter: "blur(0px)" },
                }}
                transition={{
                  duration: 0.8,
                  ease: [0.21, 0.47, 0.32, 0.98],
                }}
                className="flex min-h-[360px] flex-col justify-between gap-6 border-b border-b-border p-6 transition-all duration-500 hover:bg-muted/40 lg:border-r lg:border-b-0 lg:p-10 last:border-r-0"
              >
                <div className="flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-xl font-semibold text-primary">
                  0{index + 1}
                </div>
                <div className="flex flex-col gap-4">
                  <h3 className="text-2xl font-medium text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-lg text-muted-foreground">
                    {step.description}
                  </p>
                </div>
                <Button
                  nativeButton={false}
                  render={<Link href={index === 0 ? "/install" : "/pricing"} prefetch={false} />}
                  className="h-auto w-fit rounded-lg px-6 py-3 hover:bg-primary/80"
                >
                  {index === 0 ? "Install GitHub App" : "View pricing"}
                </Button>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default Working
