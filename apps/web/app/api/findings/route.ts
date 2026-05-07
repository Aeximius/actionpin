import { NextResponse } from "next/server"

import { getFindingsData } from "../../lib/data-access"
import { requireApiSession } from "../_lib/auth-guard"

export async function GET() {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  const data = await getFindingsData(session.user.email)

  if (!data) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    )
  }

  return NextResponse.json(data)
}
