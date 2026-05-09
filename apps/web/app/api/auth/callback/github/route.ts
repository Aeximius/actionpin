import { auth } from "@/lib/auth"
import { toNextJsHandler } from "better-auth/next-js"
import { type NextRequest, NextResponse } from "next/server"

import {
  completeGitHubInstallation,
  completeGitHubInstallationForAuthenticatedUser,
} from "../../../../lib/data-access"
import { fetchGitHubUserProfile } from "../../../../lib/github-user"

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

function buildInstallCompletionCallbackPath(request: NextRequest) {
  const callbackUrl = new URL(request.nextUrl.pathname, request.nextUrl.origin)

  for (const key of ["installation_id", "setup_action"]) {
    const value = request.nextUrl.searchParams.get(key)
    if (value) {
      callbackUrl.searchParams.set(key, value)
    }
  }

  return `${callbackUrl.pathname}${callbackUrl.search}`
}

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

async function redirectToGitHubSignInForInstallation(request: NextRequest) {
  const callbackURL = buildInstallCompletionCallbackPath(request)
  const signInResult = await auth.api.signInSocial({
    body: {
      provider: "github",
      callbackURL,
      newUserCallbackURL: callbackURL,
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

function getRequiredEnv(name: string) {
  const value = process.env[name]

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }

  return value
}

function getRequiredEnvWithFallback(primaryName: string, fallbackName: string) {
  return process.env[primaryName] ?? getRequiredEnv(fallbackName)
}

async function exchangeGitHubAppCode({
  code,
  redirectUri,
}: {
  code: string
  redirectUri: string
}) {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: getRequiredEnvWithFallback(
        "GITHUB_APP_CLIENT_ID",
        "GITHUB_OAUTH_CLIENT_ID"
      ),
      client_secret: getRequiredEnvWithFallback(
        "GITHUB_APP_CLIENT_SECRET",
        "GITHUB_OAUTH_CLIENT_SECRET"
      ),
      code,
      redirect_uri: redirectUri,
    }),
  })

  if (!response.ok) {
    throw new Error(`GitHub code exchange failed with status ${response.status}`)
  }

  const payload = (await response.json()) as {
    access_token?: string
    error?: string
    error_description?: string
  }

  if (!payload.access_token) {
    throw new Error(
      payload.error_description ??
        payload.error ??
        "GitHub code exchange did not return an access token"
    )
  }

  return payload.access_token
}

export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.has("installation_id")) {
    const installationId = Number(request.nextUrl.searchParams.get("installation_id"))
    const code = request.nextUrl.searchParams.get("code")

    if (!Number.isSafeInteger(installationId) || installationId <= 0) {
      const onboardingUrl = buildOnboardingUrl(request)
      onboardingUrl.searchParams.set("error", "github_installation_incomplete")
      return NextResponse.redirect(onboardingUrl)
    }

    const session = await auth.api.getSession({ headers: request.headers })

    if (!session) {
      try {
        return await redirectToGitHubSignInForInstallation(request)
      } catch (error) {
        console.error("GitHub sign-in redirect for installation failed", error)
        const signInUrl = new URL("/sign-in", request.nextUrl.origin)
        signInUrl.searchParams.set(
          "callbackURL",
          buildInstallCompletionCallbackPath(request)
        )
        return NextResponse.redirect(signInUrl)
      }
    }

    try {
      if (code) {
        const accessToken = await exchangeGitHubAppCode({
          code,
          redirectUri: new URL(
            request.nextUrl.pathname,
            request.nextUrl.origin
          ).toString(),
        })
        const githubUser = await fetchGitHubUserProfile(accessToken)
        await completeGitHubInstallation({
          authUserId: session.user.id,
          fallbackEmail: session.user.email,
          fallbackName: session.user.name,
          fallbackAvatarUrl: session.user.image,
          githubUser,
          githubInstallationId: installationId,
        })
      } else {
        await completeGitHubInstallationForAuthenticatedUser({
          authUserId: session.user.id,
          fallbackEmail: session.user.email,
          fallbackName: session.user.name,
          fallbackAvatarUrl: session.user.image,
          githubInstallationId: installationId,
        })
      }

      const onboardingUrl = buildOnboardingUrl(request)
      onboardingUrl.searchParams.set("synced", "1")
      return NextResponse.redirect(onboardingUrl)
    } catch (error) {
      console.error("GitHub installation finalization failed", error)
      const onboardingUrl = buildOnboardingUrl(request)
      onboardingUrl.searchParams.set("error", "github_installation_failed")
      return NextResponse.redirect(onboardingUrl)
    }
  }

  return authHandler.GET(request)
}
