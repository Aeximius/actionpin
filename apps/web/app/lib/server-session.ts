import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"

export async function requirePageSession(callbackPath: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    redirect(`/sign-in?callbackURL=${encodeURIComponent(callbackPath)}`)
  }

  return session
}
