"use client"

import Link from "next/link"
import { motion } from "motion/react"
import { ArrowUpRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

type CTAProps = {
  className?: string
  ctaHref: string
  ctaLabel: string
  description: string
  eyebrow?: string
  title: string
}

const enterAnimation = {
  initial: { y: "5%", opacity: 0 },
  animate: { y: 0, opacity: 1 },
  transition: { duration: 0.7, delay: 0.1 },
}

export default function CTA({
  className,
  ctaHref,
  ctaLabel,
  description,
  eyebrow,
  title,
}: CTAProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[1.75rem] border border-border/70 bg-background/95 p-4 shadow-sm before:absolute before:top-14 before:left-1/2 before:h-40 before:w-[130%] before:-translate-x-1/2 before:rounded-full before:bg-linear-to-r before:from-sky-100 before:from-10% before:via-white before:via-52% before:to-amber-100 before:to-90% before:blur-3xl before:content-[''] dark:before:from-sky-400/12 dark:before:from-25% dark:before:via-black dark:before:via-54% dark:before:to-amber-300/12 dark:before:to-72%",
        className
      )}
    >
      <motion.div {...enterAnimation} className="relative flex flex-col gap-4">
        <div className="space-y-3">
          {eyebrow ? (
            <div className="inline-flex w-fit rounded-full border border-border/80 bg-background/70 px-3 py-1 text-xs font-medium">
              {eyebrow}
            </div>
          ) : null}
          <div className="space-y-2">
            <h3 className="text-base font-semibold tracking-tight">{title}</h3>
            <p className="text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
        </div>

        <Button
          asChild
          className="relative h-11 w-full overflow-hidden rounded-full p-1 ps-5 pe-14 text-sm font-medium transition-all duration-500 hover:bg-primary/80"
        >
          <Link href={ctaHref} prefetch={false}>
            <span className="relative z-10 truncate text-[1rem]">
              {ctaLabel}
            </span>
            <span className="absolute right-1 flex h-9 w-9 items-center justify-center rounded-full bg-background text-foreground">
              <ArrowUpRight className="size-4" />
            </span>
          </Link>
        </Button>
      </motion.div>
    </div>
  )
}
