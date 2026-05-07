import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { auth } from "@/lib/auth"

import { AppBrand } from "../components/app-brand"
import { SignInForm } from "./sign-in-form"

function hasEnvPair(clientIdName: string, clientSecretName: string) {
  return Boolean(process.env[clientIdName] && process.env[clientSecretName])
}

export default async function SignInPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (session) {
    redirect("/dashboard")
  }

  const githubEnabled = hasEnvPair(
    "GITHUB_OAUTH_CLIENT_ID",
    "GITHUB_OAUTH_CLIENT_SECRET"
  )
  const googleEnabled = hasEnvPair("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET")

  return (
    <main className="min-h-svh bg-background text-foreground">
      <section className="mx-auto flex min-h-svh max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <nav className="flex items-center justify-between">
          <AppBrand href="/" priority />
        </nav>
        <div className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[0.85fr_1fr]">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              GitHub Actions hardening
            </p>
            <h2 className="mt-5 text-4xl leading-tight font-semibold tracking-normal sm:text-5xl">
              Access workflow security posture with verified identity.
            </h2>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              ActionPin ties repository access, findings, policy changes, and
              remediation actions to authenticated users.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end">
            <Suspense
              fallback={
                <div className="min-h-[520px] w-full max-w-md rounded-lg border border-border bg-card" />
              }
            >
              <SignInForm
                githubEnabled={githubEnabled}
                googleEnabled={googleEnabled}
              />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  )
}
