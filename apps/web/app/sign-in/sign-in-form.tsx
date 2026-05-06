"use client"

import { FormEvent, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { GitBranch, Loader2, Mail } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { Button } from "@workspace/ui/components/button"

type OtpStep = "email" | "code"

type SignInFormProps = {
  githubEnabled: boolean
  googleEnabled: boolean
}

function getEmailName(email: string) {
  return email.split("@")[0] || "ActionPin user"
}

function getSafeCallbackURL(callbackURL: string | null) {
  if (!callbackURL || !callbackURL.startsWith("/") || callbackURL.startsWith("//")) {
    return "/dashboard"
  }

  return callbackURL
}

export function SignInForm({ githubEnabled, googleEnabled }: SignInFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackURL = useMemo(
    () => getSafeCallbackURL(searchParams.get("callbackURL")),
    [searchParams]
  )
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [step, setStep] = useState<OtpStep>("email")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function signInWithProvider(provider: "github" | "google") {
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await authClient.signIn.social({
        provider,
        callbackURL,
      })
    } catch {
      setErrorMessage(`Could not start ${provider} sign-in. Check OAuth configuration.`)
      setIsSubmitting(false)
    }
  }

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      const result = await authClient.$fetch("/email-otp/send-verification-otp", {
        method: "POST",
        throw: true,
        body: {
          email,
          type: "sign-in",
        },
      })

      if (!result) {
        throw new Error("OTP send failed")
      }

      setStep("code")
    } catch {
      setErrorMessage("Could not send a sign-in code. Check the email and try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await authClient.$fetch("/sign-in/email-otp", {
        method: "POST",
        throw: true,
        body: {
          email,
          otp,
          name: getEmailName(email),
        },
      })

      router.push(callbackURL)
      router.refresh()
    } catch {
      setErrorMessage("That code is invalid or expired.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-md border border-[#d8d5c8] bg-[#fffdf6] p-5 shadow-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#66705f]">
          Secure access
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Sign in to ActionPin</h1>
        <p className="mt-2 text-sm leading-6 text-[#66705f]">
          Use OAuth or a one-time email code to access your repositories and findings.
        </p>
      </div>

      <div className="mt-6 grid gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-10 justify-start border-[#c9c4b2] bg-transparent"
          disabled={isSubmitting || !githubEnabled}
          onClick={() => signInWithProvider("github")}
        >
          <GitBranch className="size-4" />
          {githubEnabled ? "Continue with GitHub" : "GitHub unavailable"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-10 justify-start border-[#c9c4b2] bg-transparent"
          disabled={isSubmitting || !googleEnabled}
          onClick={() => signInWithProvider("google")}
        >
          <span className="grid size-4 place-items-center rounded-full border border-[#c9c4b2] text-[10px] font-semibold">
            G
          </span>
          {googleEnabled ? "Continue with Google" : "Google unavailable"}
        </Button>
      </div>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-[#66705f]">
        <span className="h-px flex-1 bg-[#d8d5c8]" />
        Email code
        <span className="h-px flex-1 bg-[#d8d5c8]" />
      </div>

      {step === "email" ? (
        <form className="grid gap-3" onSubmit={sendOtp}>
          <label className="grid gap-2 text-sm font-medium">
            Email
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-10 rounded-md border border-[#c9c4b2] bg-white px-3 text-sm outline-none focus:border-[#1f3d2b] focus:ring-2 focus:ring-[#1f3d2b]/15"
              placeholder="you@company.com"
            />
          </label>
          <Button
            type="submit"
            className="h-10 bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]"
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
            Send code
          </Button>
        </form>
      ) : (
        <form className="grid gap-3" onSubmit={verifyOtp}>
          <label className="grid gap-2 text-sm font-medium">
            Code
            <input
              required
              inputMode="numeric"
              minLength={6}
              value={otp}
              onChange={(event) => setOtp(event.target.value)}
              className="h-10 rounded-md border border-[#c9c4b2] bg-white px-3 text-sm tracking-[0.2em] outline-none focus:border-[#1f3d2b] focus:ring-2 focus:ring-[#1f3d2b]/15"
              placeholder="000000"
            />
          </label>
          <Button
            type="submit"
            className="h-10 bg-[#1f3d2b] text-[#e9f7a4] hover:bg-[#172d20]"
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
            Verify and continue
          </Button>
          <button
            type="button"
            className="text-left text-sm text-[#66705f] underline-offset-4 hover:underline"
            onClick={() => {
              setStep("email")
              setOtp("")
              setErrorMessage(null)
            }}
          >
            Use a different email
          </button>
        </form>
      )}

      {errorMessage ? (
        <p className="mt-4 rounded-md border border-[#e0b4a5] bg-[#fff1ec] px-3 py-2 text-sm text-[#7b2f18]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
