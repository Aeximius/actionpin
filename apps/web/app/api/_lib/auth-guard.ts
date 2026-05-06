import { headers } from "next/headers"
import { NextResponse } from "next/server"

import { auth } from "@/lib/auth"

export async function requireApiSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    return {
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      session: null,
    }
  }

  return {
    response: null,
    session,
  }
}
