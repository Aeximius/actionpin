"use client"

import Link from "next/link"
import { motion } from "motion/react"

import { Button } from "@/components/ui/button"

const CTA06 = () => {
  return (
    <section className="overflow-hidden">
      <div className="mx-auto max-w-7xl px-4">
        <div className="w-full border-x border-b border-border bg-[url(/images/cta-06-bg.webp)] bg-cover bg-no-repeat">
          <div className="relative overflow-hidden px-6 py-24 text-center sm:py-32 lg:px-8">
            <div className="mx-auto flex max-w-4xl flex-col items-center gap-6">
              <motion.h2
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="text-3xl font-medium text-white sm:text-4xl md:text-6xl"
              >
                Install once, then harden every workflow that matters.
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
                className="max-w-2xl text-lg leading-relaxed text-white/85"
              >
                Start by installing the GitHub App on one repository. action pin
                creates your workspace from GitHub, runs the first scan, and lets
                you expand into private repos, PR guardrails, and reviewable fixes
                when you are ready.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <div className="relative inline-flex h-fit w-fit overflow-hidden rounded-xl p-px">
                  <span className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-md">
                    <span className="absolute -inset-full animate-spin bg-[conic-gradient(from_0deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)] animation-duration-[4s]" />
                    <span className="absolute -inset-full animate-spin bg-[conic-gradient(from_180deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)] animation-duration-[4s]" />
                  </span>
                  <Button
                    nativeButton={false}
                    render={<Link href="/install" prefetch={false} />}
                    variant="outline"
                    className="relative z-1 h-auto rounded-xl px-6 py-3 outline hover:bg-muted dark:bg-background dark:hover:bg-muted"
                  >
                    Install the GitHub App
                  </Button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default CTA06
