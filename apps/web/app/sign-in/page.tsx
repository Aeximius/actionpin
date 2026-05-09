import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { auth } from "@/lib/auth"
import { navigationData } from "@/components/data/data"
import Navbar from "@/components/layout/navbar"

import { SignInCardSkeleton } from "../components/loading-skeletons"
import { SignInForm } from "./sign-in-form"
import { buildNoIndexMetadata } from "../site-metadata"

export const metadata = buildNoIndexMetadata({
  title: "Sign In",
  description:
    "Sign in to action pin to connect GitHub, review workflow findings, and manage GitHub Actions security policies.",
})

function hasEnvPair(clientIdName: string, clientSecretName: string) {
  return Boolean(process.env[clientIdName] && process.env[clientSecretName])
}

function hasEnvPairWithFallback(
  clientIdName: string,
  clientSecretName: string,
  fallbackClientIdName: string,
  fallbackClientSecretName: string
) {
  return Boolean(
    (process.env[clientIdName] ?? process.env[fallbackClientIdName]) &&
      (process.env[clientSecretName] ?? process.env[fallbackClientSecretName])
  )
}

export default async function SignInPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (session) {
    redirect("/dashboard")
  }

  const githubEnabled = hasEnvPairWithFallback(
    "GITHUB_OAUTH_CLIENT_ID",
    "GITHUB_OAUTH_CLIENT_SECRET",
    "GITHUB_APP_CLIENT_ID",
    "GITHUB_APP_CLIENT_SECRET"
  )
  const googleEnabled = hasEnvPair("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET")

  return (
    <main className="min-h-svh bg-background text-foreground">
      <Navbar navigationData={navigationData} />
      <section className="px-4 pt-8 pb-16 md:px-6 lg:px-8 lg:pt-10 xl:px-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex justify-center lg:hidden">
            <Suspense fallback={<SignInCardSkeleton />}>
              <SignInForm
                githubEnabled={githubEnabled}
                googleEnabled={googleEnabled}
              />
            </Suspense>
          </div>

          <div className="hidden border-x border-border lg:block">
            <div className="grid gap-12 px-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:px-14 lg:py-18">
              <div className="max-w-xl">
                <h1 className="text-4xl leading-tight font-medium tracking-tight xl:text-5xl">
                  Sign in to review findings, fix workflows, and manage GitHub
                  Actions guardrails.
                </h1>
                <p className="mt-5 text-base leading-8 text-muted-foreground sm:text-lg">
                  Use GitHub, Google, or a one-time email code to access action
                  pin, connect repositories, and keep GitHub Actions security
                  work tied to a verified identity.
                </p>
                <ul className="mt-8 grid gap-3 text-sm leading-7 text-muted-foreground">
                  <li>
                    Repository access, findings, and remediation actions stay
                    tied to authenticated users.
                  </li>
                  <li>
                    One-time codes keep onboarding simple when OAuth is not
                    available.
                  </li>
                  <li>
                    Callback redirects stay scoped to internal paths for safer
                    sign-in flows.
                  </li>
                </ul>
              </div>
              <div className="flex justify-end">
                <Suspense fallback={<SignInCardSkeleton />}>
                  <SignInForm
                    githubEnabled={githubEnabled}
                    googleEnabled={googleEnabled}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
