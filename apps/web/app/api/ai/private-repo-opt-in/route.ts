import { NextResponse } from "next/server"

import { setOrganizationAiPrivateRepoOptIn } from "../../../lib/data-access"
import { requireApiSession } from "../../_lib/auth-guard"

export async function PATCH(request: Request) {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  const body = await request.json() as { enabled?: unknown }

  if (typeof body.enabled !== "boolean") {
    return NextResponse.json(
      { error: "enabled must be a boolean" },
      { status: 400 }
    )
  }

  const result = await setOrganizationAiPrivateRepoOptIn({
    userEmail: session.user.email,
    enabled: body.enabled,
  })

  if (!result) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    )
  }

  return NextResponse.json(result)
}
