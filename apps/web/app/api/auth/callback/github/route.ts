import { auth } from "@/lib/auth"
import { toNextJsHandler } from "better-auth/next-js"
import { type NextRequest, NextResponse } from "next/server"

import { completeGitHubInstallation } from "../../../../lib/data-access"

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

async function fetchGitHubUser(accessToken: string) {
  const [userResponse, emailsResponse] = await Promise.all([
    fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${accessToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }),
    fetch("https://api.github.com/user/emails", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${accessToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }),
  ])

  if (!userResponse.ok) {
    throw new Error(`GitHub user fetch failed with status ${userResponse.status}`)
  }

  const user = (await userResponse.json()) as {
    id: number
    login: string
    email: string | null
    name: string | null
    avatar_url: string | null
  }
  const emails = emailsResponse.ok
    ? ((await emailsResponse.json()) as Array<{
        email: string
        primary: boolean
        verified: boolean
      }>)
    : []
  const primaryEmail =
    emails.find((email) => email.primary && email.verified)?.email ??
    emails.find((email) => email.verified)?.email ??
    user.email

  return {
    id: user.id,
    login: user.login,
    email: primaryEmail,
    name: user.name,
    avatarUrl: user.avatar_url,
  }
}

export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.has("installation_id")) {
    const session = await auth.api.getSession({ headers: request.headers })
    const installationId = Number(request.nextUrl.searchParams.get("installation_id"))
    const code = request.nextUrl.searchParams.get("code")

    if (!session) {
      const signInUrl = new URL("/sign-in", request.nextUrl.origin)
      signInUrl.searchParams.set(
        "callbackURL",
        `${request.nextUrl.pathname}${request.nextUrl.search}`
      )
      return NextResponse.redirect(signInUrl)
    }

    if (!Number.isSafeInteger(installationId) || installationId <= 0 || !code) {
      const onboardingUrl = buildOnboardingUrl(request)
      onboardingUrl.searchParams.set("error", "github_installation_incomplete")
      return NextResponse.redirect(onboardingUrl)
    }

    try {
      const accessToken = await exchangeGitHubAppCode({
        code,
        redirectUri: new URL(
          request.nextUrl.pathname,
          request.nextUrl.origin
        ).toString(),
      })
      const githubUser = await fetchGitHubUser(accessToken)
      await completeGitHubInstallation({
        authUserId: session.user.id,
        fallbackEmail: session.user.email,
        fallbackName: session.user.name,
        fallbackAvatarUrl: session.user.image,
        githubUser,
        githubInstallationId: installationId,
      })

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
