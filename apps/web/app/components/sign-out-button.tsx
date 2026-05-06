"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"

import { signOut } from "@/lib/auth-client"
import { Button } from "@workspace/ui/components/button"

export function SignOutButton() {
  const router = useRouter()

  async function handleSignOut() {
    await signOut()
    router.push("/sign-in")
    router.refresh()
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="mt-3 w-full justify-start border-[#d8d5c8] bg-transparent text-[#4f584d]"
      onClick={handleSignOut}
    >
      <LogOut className="size-4" />
      Sign out
    </Button>
  )
}
