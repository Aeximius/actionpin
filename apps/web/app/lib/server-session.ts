import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"

import { hasCurrentOrganization } from "./data-access"

export async function requirePageSession(callbackPath: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect(`/sign-in?callbackURL=${encodeURIComponent(callbackPath)}`)
  }

  return session
}

export async function requireWorkspaceSession(callbackPath: string) {
  const session = await requirePageSession(callbackPath)
  const organizationExists = await hasCurrentOrganization(session.user.email)

  if (!organizationExists) {
    redirect("/onboarding")
  }

  return session
}
