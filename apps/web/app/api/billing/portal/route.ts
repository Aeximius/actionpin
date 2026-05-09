import { NextResponse } from "next/server"

import {
  BillingAuthorizationError,
  createBillingPortalUrl,
} from "../../../lib/data-access"
import { requireApiSession } from "../../_lib/auth-guard"

export async function POST() {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  let portalUrl: string | null

  try {
    portalUrl = await createBillingPortalUrl(session.user.email)
  } catch (error) {
    if (error instanceof BillingAuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    console.warn("Stripe billing portal session could not be created", {
      userEmail: session.user.email,
      error: error instanceof Error ? error.message : "Unknown error",
    })

    return NextResponse.json(
      { error: "Billing portal is temporarily unavailable" },
      { status: 502 }
    )
  }

  if (!portalUrl) {
    return NextResponse.json(
      { error: "Billing portal is not available for this workspace" },
      { status: 409 }
    )
  }

  return NextResponse.redirect(portalUrl, 303)
}
