import { type NextRequest, NextResponse } from "next/server"

import { auth } from "@/lib/auth"

import { tryCompleteMissingGitHubInstallation } from "../lib/data-access"
import { buildGitHubInstallUrl } from "../lib/github-install-url"

function appendAuthSetCookieHeaders(source: Headers, response: NextResponse) {
  const getSetCookie = (
    source as Headers & {
      getSetCookie?: () => string[]
    }
  ).getSetCookie
  const setCookieHeaders = getSetCookie?.call(source)

  if (setCookieHeaders?.length) {
    for (const setCookieHeader of setCookieHeaders) {
      response.headers.append("set-cookie", setCookieHeader)
    }
    return
  }

  const setCookieHeader = source.get("set-cookie")
  if (setCookieHeader) {
    response.headers.append("set-cookie", setCookieHeader)
  }
}

async function redirectToGitHubSignIn(request: NextRequest) {
  const signInResult = await auth.api.signInSocial({
    body: {
      provider: "github",
      callbackURL: "/install",
      newUserCallbackURL: "/install",
      errorCallbackURL: "/sign-in",
      disableRedirect: true,
      requestSignUp: true,
    },
    headers: request.headers,
    returnHeaders: true,
  })

  if (!signInResult.response.url) {
    throw new Error("GitHub sign-in did not return an authorization URL")
  }

  const response = NextResponse.redirect(signInResult.response.url)
  appendAuthSetCookieHeaders(signInResult.headers, response)
  return response
}

function redirectToSignIn(request: NextRequest) {
  const signInUrl = new URL("/sign-in", request.nextUrl.origin)
  signInUrl.searchParams.set("callbackURL", "/install")
  return NextResponse.redirect(signInUrl)
}

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  })

  if (!session) {
    try {
      return await redirectToGitHubSignIn(request)
    } catch (error) {
      console.error("GitHub install sign-in redirect failed", error)
      return redirectToSignIn(request)
    }
  }

  try {
    const completedInstallation = await tryCompleteMissingGitHubInstallation({
      authUserId: session.user.id,
      fallbackEmail: session.user.email,
      fallbackName: session.user.name,
      fallbackAvatarUrl: session.user.image,
    })

    if (completedInstallation) {
      const onboardingUrl = new URL("/onboarding", request.nextUrl.origin)
      onboardingUrl.searchParams.set("synced", "1")
      return NextResponse.redirect(onboardingUrl)
    }
  } catch (error) {
    console.error("GitHub install recovery failed", error)
  }

  return NextResponse.redirect(
    buildGitHubInstallUrl({ userId: session?.user.id })
  )
}
