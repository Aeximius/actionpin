import { NextResponse } from "next/server"

import { requireApiSession } from "../_lib/auth-guard"
import { activity } from "../../lib/demo-data"

export async function GET() {
  const { response } = await requireApiSession()

  if (response) {
    return response
  }

  return NextResponse.json({ activity })
}
