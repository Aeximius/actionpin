import { NextResponse } from "next/server"

import { queueManualOrganizationScan } from "../../../lib/data-access"
import { requireApiSession } from "../../_lib/auth-guard"

export async function POST() {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  const result = await queueManualOrganizationScan({
    userEmail: session.user.email,
  })

  if (!result) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    )
  }

  return NextResponse.json({
    queued: true,
    scanCount: result.scanCount,
  })
}
