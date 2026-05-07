import { type NextRequest, NextResponse } from "next/server"

import { decodeGitHubInstallState } from "../../../../lib/github-install-state"

function getConfiguredOrigins() {
  return [
    process.env.BETTER_AUTH_URL,
    process.env.APP_URL,
    "https://actionpin.dev",
    "https://www.actionpin.dev",
  ].filter((origin): origin is string => Boolean(origin))
}

function isAllowedReturnOrigin(returnOrigin: string, currentOrigin: string) {
  try {
    const originUrl = new URL(returnOrigin)

    if (originUrl.origin === currentOrigin) {
      return true
    }

    if (originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1") {
      return originUrl.protocol === "http:" || originUrl.protocol === "https:"
    }

    return getConfiguredOrigins().some(
      (configuredOrigin) => new URL(configuredOrigin).origin === originUrl.origin
    )
  } catch {
    return false
  }
}

function buildRedirectUrl(request: NextRequest) {
  const state = decodeGitHubInstallState(request.nextUrl.searchParams.get("state"))
  const returnOrigin = state?.returnOrigin

  if (
    returnOrigin &&
    isAllowedReturnOrigin(returnOrigin, request.nextUrl.origin) &&
    returnOrigin !== request.nextUrl.origin
  ) {
    const callbackUrl = new URL("/api/auth/github/callback", returnOrigin)
    request.nextUrl.searchParams.forEach((value, key) => {
      callbackUrl.searchParams.set(key, value)
    })
    return callbackUrl
  }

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
  return NextResponse.redirect(buildRedirectUrl(request))
}
