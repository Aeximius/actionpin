import Link from "next/link"
import { connection } from "next/server"

import { Button } from "@workspace/ui/components/button"

import { AppBrand } from "../components/app-brand"
import { ThemeToggle } from "../components/theme-toggle"
import { getPricingPlans } from "./pricing-config"
import { PricingPageClient } from "./pricing-page-client"

export default async function PricingPage() {
  await connection()

  const plans = getPricingPlans()

  return (
    <main className="min-h-svh bg-background text-foreground">
      <div className="mx-auto flex min-h-svh max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <nav className="flex items-center justify-between gap-4">
          <AppBrand href="/" priority />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline">
              <Link href="/dashboard" prefetch={false}>
                Dashboard
              </Link>
            </Button>
          </div>
        </nav>

        <section className="flex-1 py-14 sm:py-18">
          <PricingPageClient plans={plans} />
        </section>
      </div>
    </main>
  )
}
