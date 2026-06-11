import { headers } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"

import { auth } from "@/lib/auth"

import {
  BillingAuthorizationError,
  createBillingCheckoutUrl,
  hasCurrentOrganization,
} from "../../../lib/data-access"
import {
  getPlanStripePriceId,
  getPricingPlan,
  isPricingInterval,
} from "../../../pricing/pricing-config"

export async function GET() {
  return NextResponse.json(
    { error: "Use POST when creating a Stripe Checkout Session" },
    { status: 405 }
  )
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const plan = getPricingPlan(
    readFormValue(formData.get("plan")) ??
      request.nextUrl.searchParams.get("plan")
  )
  const interval =
    readFormValue(formData.get("interval")) ??
    request.nextUrl.searchParams.get("interval")

  if (!plan || !isPricingInterval(interval)) {
    return NextResponse.json(
      { error: "Invalid pricing checkout request" },
      { status: 400 }
    )
  }

  if (plan.contactHref) {
    return NextResponse.redirect(plan.contactHref)
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    const signInUrl = new URL("/sign-in", request.url)
    signInUrl.searchParams.set(
      "callbackURL",
      `${request.nextUrl.pathname}${request.nextUrl.search}`
    )

    return NextResponse.redirect(signInUrl)
  }

  const organizationExists = await hasCurrentOrganization(session.user.email)

  if (!organizationExists) {
    return NextResponse.redirect(new URL("/onboarding", request.url))
  }

  if (plan.id === "free") {
    return NextResponse.redirect(new URL("/connect", request.url))
  }

  const stripePriceId = getPlanStripePriceId(plan.id, interval)

  if (!stripePriceId) {
    return NextResponse.redirect(
      new URL("/pricing?checkout=unavailable", request.url)
    )
  }

  try {
    const checkoutUrl = await createBillingCheckoutUrl({
      interval,
      planId: plan.id,
      stripePriceId,
      userEmail: session.user.email,
    })

    if (!checkoutUrl) {
      return NextResponse.redirect(
        new URL("/pricing?checkout=unavailable", request.url)
      )
    }

    return NextResponse.redirect(checkoutUrl, 303)
  } catch (error) {
    if (error instanceof BillingAuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    console.error("Stripe checkout session could not be created", {
      error: error instanceof Error ? error.message : "Unknown error",
      interval,
      planId: plan.id,
    })

    return NextResponse.redirect(
      new URL("/pricing?checkout=unavailable", request.url)
    )
  }
}

function readFormValue(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : null
}
