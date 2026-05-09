"use client"

import { FormEvent, useMemo, useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2, Mail } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  REGEXP_ONLY_DIGITS,
} from "@workspace/ui/components/input-otp"
import { Label } from "@workspace/ui/components/label"
import { Separator } from "@workspace/ui/components/separator"

import { ProviderLogo } from "../components/provider-logo"

type OtpStep = "email" | "code"

type SignInFormProps = {
  githubEnabled: boolean
  googleEnabled: boolean
}

function getEmailName(email: string) {
  return email.split("@")[0] || "action pin user"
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

function maskEmail(email: string) {
  const [localPart = "", domain = ""] = email.split("@")

  if (!localPart || !domain) {
    return email
  }

  if (localPart.length <= 2) {
    return `${localPart[0] ?? ""}*@${domain}`
  }

  return `${localPart.slice(0, 2)}${"*".repeat(
    Math.max(localPart.length - 2, 2)
  )}@${domain}`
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

      setOtp("")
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
    <div className="w-full max-w-md rounded-3xl border border-border/70 bg-card px-6 py-6 shadow-sm sm:px-7 sm:py-7">
      <Image
        alt="action pin"
        src="/logos/actionpin_logo.svg"
        width={191}
        height={30}
        priority
        className="h-9 w-auto"
      />

      <div className="mt-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          {step === "email" ? "Sign in" : "Verify your sign-in"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          {step === "email"
            ? "Use OAuth or a one-time email code to access repositories, workflow findings, and GitHub Actions policy settings."
            : "Enter the six-digit code we sent to your inbox to finish signing in to action pin."}
        </p>
      </div>

      {step === "email" ? (
        <>
          <div className="mt-8 grid gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-11 justify-center gap-3 rounded-xl border-border/70 bg-transparent"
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
                className="h-11 justify-center gap-3 rounded-xl border-border/70 bg-transparent"
                disabled={isSubmitting}
                onClick={() => signInWithProvider("google")}
              >
                <ProviderLogo provider="google" />
                Continue with Google
              </Button>
            ) : null}
          </div>

          <div className="my-6 flex items-center gap-3 text-xs tracking-[0.14em] text-muted-foreground uppercase">
            <Separator className="flex-1" />
            Email code
            <Separator className="flex-1" />
          </div>

          <form className="grid gap-4" onSubmit={sendOtp}>
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Work email
              </Label>
              <Input
                id="email"
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11 rounded-xl border-border/70 bg-background/70 px-3"
                placeholder="you@company.com"
              />
            </div>
            <Button
              type="submit"
              className="h-11 rounded-xl"
              disabled={isSubmitting}
              size="lg"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Mail className="size-4" />
              )}
              Send code
            </Button>
          </form>

          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            We&apos;ll send a six-digit sign-in code. New users can follow the
            same path and create their action pin access profile on first
            entry.
          </p>
        </>
      ) : (
        <form className="mt-8 grid gap-6" onSubmit={verifyOtp}>
          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              Verification code sent to
            </p>
            <p className="mt-2 text-sm font-semibold tracking-[0.16em] uppercase">
              {maskEmail(email)}
            </p>
          </div>

          <div className="grid gap-3">
            <Label htmlFor="otp" className="text-sm font-medium">
              Enter your 6-digit code
            </Label>
            <InputOTP
              id="otp"
              autoComplete="one-time-code"
              className="w-full"
              containerClassName="w-full"
              disabled={isSubmitting}
              inputMode="numeric"
              maxLength={6}
              onChange={setOtp}
              pattern={REGEXP_ONLY_DIGITS}
              required
              value={otp}
            >
              <InputOTPGroup className="mx-auto flex w-fit gap-2 sm:gap-3">
                <InputOTPSlot
                  index={0}
                  className="size-11 rounded-xl border text-base sm:size-12"
                />
                <InputOTPSlot
                  index={1}
                  className="size-11 rounded-xl border text-base sm:size-12"
                />
                <InputOTPSlot
                  index={2}
                  className="size-11 rounded-xl border text-base sm:size-12"
                />
                <InputOTPSlot
                  index={3}
                  className="size-11 rounded-xl border text-base sm:size-12"
                />
                <InputOTPSlot
                  index={4}
                  className="size-11 rounded-xl border text-base sm:size-12"
                />
                <InputOTPSlot
                  index={5}
                  className="size-11 rounded-xl border text-base sm:size-12"
                />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <div className="grid gap-3">
            <Button
              type="submit"
              className="h-11 rounded-xl"
              disabled={isSubmitting || otp.length !== 6}
              size="lg"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Verify and continue
            </Button>
            <button
              type="button"
              className="text-left text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              onClick={() => {
                setStep("email")
                setOtp("")
                setErrorMessage(null)
              }}
            >
              Use a different email
            </button>
          </div>
        </form>
      )}

      {errorMessage ? (
        <p className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
