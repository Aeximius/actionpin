import { headers } from "next/headers"
import { NextResponse } from "next/server"

import { auth } from "@/lib/auth"

import { buildGitHubInstallUrl } from "../lib/github-install-url"

export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  return NextResponse.redirect(
    buildGitHubInstallUrl({ userId: session?.user.id })
  )
}
