import { NextResponse } from "next/server"

import { getShellData } from "../../lib/data-access"
import { requireApiSession } from "../_lib/auth-guard"

export async function GET() {
  const { response, session } = await requireApiSession()

  if (response) {
    return response
  }

  const data = await getShellData(session.user.email)

  if (!data) {
    return NextResponse.json(
      { error: "Organization not found" },
      { status: 404 }
    )
  }

  return NextResponse.json({
    ...data,
    user: {
      name: data.user.name ?? session.user.name ?? session.user.email,
      email: data.user.email ?? session.user.email,
      avatarUrl: data.user.avatarUrl ?? session.user.image ?? null,
    },
  })
}
