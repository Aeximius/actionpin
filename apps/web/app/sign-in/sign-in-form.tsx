"use client"

import { FormEvent, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2, Mail } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { Button } from "@workspace/ui/components/button"

import { ProviderLogo } from "../components/provider-logo"

type OtpStep = "email" | "code"

type SignInFormProps = {
  githubEnabled: boolean
  googleEnabled: boolean
}

function getEmailName(email: string) {
  return email.split("@")[0] || "ActionPin user"
}

function getSafeCallbackURL(callbackURL: string | null) {
  if (
    !callbackURL ||
    !callbackURL.startsWith("/") ||
    callbackURL.startsWith("//")
  ) {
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
        newUserCallbackURL: callbackURL,
        errorCallbackURL: "/sign-in",
      })
    } catch {
      setErrorMessage(
        `Could not start ${provider} sign-in. Check OAuth configuration.`
      )
      setIsSubmitting(false)
    }
  }

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      const result = await authClient.$fetch(
        "/email-otp/send-verification-otp",
        {
          method: "POST",
          throw: true,
          body: {
            email,
            type: "sign-in",
          },
        }
      )

      if (!result) {
        throw new Error("OTP send failed")
      }

      setStep("code")
    } catch {
      setErrorMessage(
        "Could not send a sign-in code. Check the email and try again."
      )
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
    <div className="w-full max-w-md rounded-md border border-border bg-card p-5 shadow-sm">
      <div>
        <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Secure access
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Sign in to ActionPin
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Use OAuth or a one-time email code to access your repositories and
          findings.
        </p>
      </div>

      <div className="mt-6 grid gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-10 justify-center gap-3 border-border bg-transparent"
          disabled={isSubmitting || !githubEnabled}
          onClick={() => signInWithProvider("github")}
        >
          <ProviderLogo provider="github" />
          {githubEnabled ? "Continue with GitHub" : "GitHub unavailable"}
        </Button>
        {googleEnabled ? (
          <Button
            type="button"
            variant="outline"
            className="h-10 justify-center gap-3 border-border bg-transparent"
            disabled={isSubmitting}
            onClick={() => signInWithProvider("google")}
          >
            <ProviderLogo provider="google" />
            Continue with Google
          </Button>
        ) : null}
      </div>

      <div className="my-6 flex items-center gap-3 text-xs tracking-[0.14em] text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" />
        Email code
        <span className="h-px flex-1 bg-border" />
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
              className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
              placeholder="you@company.com"
            />
          </label>
          <Button
            type="submit"
            className="h-10 bg-primary text-primary-foreground hover:bg-primary/80"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Mail className="size-4" />
            )}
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
              className="h-10 rounded-md border border-border bg-background px-3 text-sm tracking-[0.2em] outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
              placeholder="000000"
            />
          </label>
          <Button
            type="submit"
            className="h-10 bg-primary text-primary-foreground hover:bg-primary/80"
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
            Verify and continue
          </Button>
          <button
            type="button"
            className="text-left text-sm text-muted-foreground underline-offset-4 hover:underline"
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
        <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
