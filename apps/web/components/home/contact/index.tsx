"use client"

import { useEffect, useState } from "react"
import { Mail, ShieldCheck, Workflow } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  type ContactInquiryErrors,
  type ContactInquiryField,
  getEmptyContactInquiry,
  validateContactInquiry,
} from "@/lib/contact-inquiry"

type SubmissionStatus = "idle" | "submitting" | "success" | "error"

function getFieldErrorId(field: ContactInquiryField) {
  return `contact-${field}-error`
}

function isErrorResponse(
  value: unknown
): value is { error?: string; errors?: ContactInquiryErrors } {
  return Boolean(value) && typeof value === "object"
}

export default function Contact() {
  const [formData, setFormData] = useState(getEmptyContactInquiry)
  const [errors, setErrors] = useState<ContactInquiryErrors>({})
  const [status, setStatus] = useState<SubmissionStatus>("idle")
  const [statusMessage, setStatusMessage] = useState("")

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target as {
      name: ContactInquiryField
      value: string
    }
    setFormData((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))

    if (status !== "submitting") {
      setStatus("idle")
      setStatusMessage("")
    }
  }

  const reset = () => {
    setFormData(getEmptyContactInquiry())
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    const validation = validateContactInquiry(formData)

    if (!validation.success) {
      setErrors(validation.errors)
      setStatus("error")
      setStatusMessage("Please fix the highlighted fields.")
      return
    }

    setErrors({})
    setStatus("submitting")
    setStatusMessage("")

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      })
      const responseBody = (await response.json().catch(() => null)) as unknown

      if (!response.ok) {
        if (isErrorResponse(responseBody) && responseBody.errors) {
          setErrors(responseBody.errors)
        }

        throw new Error(
          isErrorResponse(responseBody) && responseBody.error
            ? responseBody.error
            : "Unable to send contact inquiry"
        )
      }

      setStatus("success")
      setStatusMessage("Your request has been sent. We'll follow up by email.")
      reset()
    } catch {
      setStatus("error")
      setStatusMessage(
        "We could not send your request. Please try again in a moment."
      )
    }
  }

  useEffect(() => {
    if (status === "success") {
      const timer = setTimeout(() => {
        setStatus("idle")
        setStatusMessage("")
      }, 10000)
      return () => clearTimeout(timer)
    }
  }, [status])

  return (
    <section id="contact" className="scroll-mt-16 px-5 xl:px-0">
      <div className="mx-auto max-w-7xl px-4">
        <div className="border-x p-8 lg:p-12">
          <div className="pb-4 sm:pb-10 lg:pb-16">
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
              Contact
            </p>
            <h2 className="mt-4 text-3xl font-medium text-foreground sm:text-4xl md:text-5xl">
              Request a pilot or workflow review.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
              Tell us how your team uses GitHub Actions, what workflows you want
              scanned, and where reviews are slowing down. We&apos;ll help you
              decide whether action pin is the right fit.
            </p>
          </div>
          <div className="grid grid-cols-12 gap-6 lg:gap-10">
            <div className="col-span-12 lg:col-span-5">
              <div className="h-full rounded-lg bg-[url(/images/cta-06-bg.webp)] bg-cover bg-center p-5 lg:p-10">
                <div className="flex flex-col gap-10">
                  <div className="flex flex-col gap-2">
                    <h4 className="text-3xl font-medium text-white">
                      Best fit
                    </h4>
                    <p className="text-white/90">
                      Small engineering teams that use GitHub Actions for CI,
                      releases, deploys, or repository automation.
                    </p>
                  </div>

                  <div className="flex flex-col gap-6">
                    <div className="flex items-start gap-4">
                      <ShieldCheck className="mt-0.5 size-6 text-white" />
                      <p className="text-white/90">
                        Reviewable fixes for SHA pinning and explicit workflow
                        permissions.
                      </p>
                    </div>

                    <div className="flex items-start gap-4">
                      <Workflow className="mt-0.5 size-6 text-white" />
                      <p className="text-white/90">
                        Pull request guardrails for new workflow changes before
                        they merge.
                      </p>
                    </div>

                    <div className="flex items-start gap-4">
                      <Mail className="mt-0.5 size-6 text-white" />
                      <p className="text-white/90">
                        Private follow-up by email after you submit the form.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-7">
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="space-y-2">
                    <Label
                      htmlFor="name"
                      className="gap-0.5 text-sm font-normal text-card-foreground capitalize"
                    >
                      Full name<span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      name="name"
                      placeholder="Your name"
                      value={formData.name}
                      onChange={handleChange}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={
                        errors.name ? getFieldErrorId("name") : undefined
                      }
                      required
                      className="rounded-md px-6 py-6 shadow-none focus:ring-0! focus:ring-primary focus:ring-offset-0"
                    />
                    {errors.name ? (
                      <p
                        id={getFieldErrorId("name")}
                        className="text-sm font-medium text-red-600"
                      >
                        {errors.name}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="team"
                      className="gap-0.5 text-sm font-normal text-card-foreground capitalize"
                    >
                      Team size<span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="team"
                      name="team"
                      placeholder="e.g. 6 engineers"
                      value={formData.team}
                      onChange={handleChange}
                      aria-invalid={Boolean(errors.team)}
                      aria-describedby={
                        errors.team ? getFieldErrorId("team") : undefined
                      }
                      required
                      className="rounded-md px-6 py-6 shadow-none focus:ring-0! focus:ring-primary focus:ring-offset-0"
                    />
                    {errors.team ? (
                      <p
                        id={getFieldErrorId("team")}
                        className="text-sm font-medium text-red-600"
                      >
                        {errors.team}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="email"
                    className="gap-0.5 text-sm font-normal text-card-foreground capitalize"
                  >
                    Work email<span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="you@company.com"
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? getFieldErrorId("email") : undefined
                    }
                    required
                    className="rounded-md px-6 py-6 shadow-none focus:ring-0! focus:ring-primary focus:ring-offset-0"
                  />
                  {errors.email ? (
                    <p
                      id={getFieldErrorId("email")}
                      className="text-sm font-medium text-red-600"
                    >
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="message"
                    className="gap-0.5 text-sm font-normal text-card-foreground capitalize"
                  >
                    What workflows do you want to secure?
                    <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    id="message"
                    name="message"
                    placeholder="Tell us about your CI, deploy, release, or repository automation workflows."
                    value={formData.message}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? getFieldErrorId("message") : undefined
                    }
                    required
                    className="min-h-[110px] rounded-md px-6 py-4 shadow-none focus:ring-0! focus:ring-primary focus:ring-offset-0"
                  />
                  {errors.message ? (
                    <p
                      id={getFieldErrorId("message")}
                      className="text-sm font-medium text-red-600"
                    >
                      {errors.message}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  disabled={status === "submitting"}
                  className="h-12 cursor-pointer rounded-full bg-black px-8 text-base font-medium text-white capitalize hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/80"
                >
                  {status === "submitting" ? "Sending..." : "Request review"}
                </Button>

                {statusMessage ? (
                  <p
                    className={
                      status === "success"
                        ? "font-medium text-primary"
                        : "font-medium text-red-600"
                    }
                    role="status"
                  >
                    {statusMessage}
                  </p>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
