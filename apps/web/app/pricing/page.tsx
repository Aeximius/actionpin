import { connection } from "next/server"

import { navigationData } from "@/components/data/data"
import Contact from "@/components/home/contact"
import Navbar from "@/components/layout/navbar"
import Footer from "@/components/layout/footer"
import Spacer from "@/components/shared/spacer"

import { getPricingPlans } from "./pricing-config"
import { PricingPageClient } from "./pricing-page-client"
import { buildPageMetadata } from "../site-metadata"

export const metadata = buildPageMetadata({
  title: "GitHub Actions Security Pricing",
  description:
    "See action pin pricing for GitHub Actions security scanning, workflow hardening, reviewable fix PRs, and PR guardrails for small teams.",
  path: "/pricing",
})

export default async function PricingPage() {
  await connection()

  const plans = getPricingPlans()

  return (
    <>
      <Navbar navigationData={navigationData} />
      <main className="relative isolate min-h-svh overflow-hidden bg-background text-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <div
            className="absolute inset-0 opacity-35 dark:opacity-60"
            style={{
              backgroundImage:
                "radial-gradient(circle, var(--theme-primary) 1px, transparent 1.6px)",
              backgroundPosition: "top center",
              backgroundSize: "40px 40px",
            }}
          />
          <div
            className="absolute top-24 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, var(--theme-primary) 0%, transparent 72%)",
            }}
          />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-background via-background/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/75 to-transparent" />
        </div>

        <section className="relative z-10 mx-auto max-w-[84rem] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 xl:px-16">
          <PricingPageClient plans={plans} />
        </section>
      </main>
      <Spacer />
      <Contact />
      <Spacer />
      <Footer />
    </>
  )
}
