import { type NextRequest, NextResponse } from "next/server"

import {
  BillingAuthorizationError,
  cancelBillingSubscription,
} from "../../../lib/data-access"
import { requireApiSession } from "../../_lib/auth-guard"

export async function POST(request: NextRequest) {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  try {
    const cancellation = await cancelBillingSubscription(session.user.email)

    if (!cancellation) {
      return NextResponse.json(
        { error: "No active subscription is available to cancel" },
        { status: 409 }
      )
    }

    return NextResponse.redirect(
      new URL("/billing?cancellation=scheduled", request.url),
      303
    )
  } catch (error) {
    if (error instanceof BillingAuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    console.warn("Stripe subscription cancellation could not be scheduled", {
      userEmail: session.user.email,
      error: error instanceof Error ? error.message : "Unknown error",
    })

    return NextResponse.json(
      { error: "Subscription cancellation is temporarily unavailable" },
      { status: 502 }
    )
  }
}
