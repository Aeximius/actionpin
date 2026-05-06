import Link from "next/link"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { ShieldCheck } from "lucide-react"

import { auth } from "@/lib/auth"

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

  const githubEnabled = hasEnvPair("GITHUB_OAUTH_CLIENT_ID", "GITHUB_OAUTH_CLIENT_SECRET")
  const googleEnabled = hasEnvPair("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET")

  return (
    <main className="min-h-svh bg-[#f6f5f0] text-[#20241f]">
      <section className="mx-auto flex min-h-svh max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <nav className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-8 place-items-center rounded-md bg-[#1f3d2b] text-[#e9f7a4]">
              <ShieldCheck className="size-4" />
            </span>
            ActionPin
          </Link>
        </nav>
        <div className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[0.85fr_1fr]">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#66705f]">
              GitHub Actions hardening
            </p>
            <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-normal sm:text-5xl">
              Access workflow security posture with verified identity.
            </h2>
            <p className="mt-5 text-lg leading-8 text-[#4f584d]">
              ActionPin ties repository access, findings, policy changes, and remediation
              actions to authenticated users.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end">
            <Suspense
              fallback={
                <div className="min-h-[520px] w-full max-w-md rounded-lg border border-[#d8d4c7] bg-white/80" />
              }
            >
              <SignInForm githubEnabled={githubEnabled} googleEnabled={googleEnabled} />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  )
}
