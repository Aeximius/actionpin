import { auth } from "@/lib/auth"
import { toNextJsHandler } from "better-auth/next-js"
import { type NextRequest, NextResponse } from "next/server"

const authHandler = toNextJsHandler(auth)

function buildOnboardingUrl(request: NextRequest) {
  const onboardingUrl = new URL("/onboarding", request.nextUrl.origin)

  for (const key of ["installation_id", "setup_action"]) {
    const value = request.nextUrl.searchParams.get(key)
    if (value) {
      onboardingUrl.searchParams.set(key, value)
    }
  }

  return onboardingUrl
}

export function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.has("installation_id")) {
    return NextResponse.redirect(buildOnboardingUrl(request))
  }

  return authHandler.GET(request)
}
