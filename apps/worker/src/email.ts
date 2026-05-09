import { Resend, type CreateEmailOptions } from "resend"

export interface DigestEmail {
  html: string
  organizationId: string
  recipients: string[]
  subject: string
  text: string
}

export interface EmailSender {
  sendDigestEmail(email: DigestEmail): Promise<{ id: string | null }>
}

export function createResendEmailSender({
  emailFrom,
  resendApiKey,
}: {
  emailFrom: string
  resendApiKey: string
}): EmailSender {
  const resend = new Resend(resendApiKey)

  return {
    async sendDigestEmail(email) {
      const options = {
        from: emailFrom,
        to: email.recipients,
        subject: email.subject,
        text: email.text,
        html: email.html,
        headers: {
          "X-Entity-Ref-ID": `weekly-digest:${email.organizationId}`,
        },
        tags: [{ name: "category", value: "weekly-digest" }],
      } satisfies CreateEmailOptions

      const { data, error } = await resend.emails.send(options)

      if (error) {
        throw new Error(error.message)
      }

      return { id: data?.id ?? null }
    },
  }
}
