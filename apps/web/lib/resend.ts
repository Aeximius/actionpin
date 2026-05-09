import { Resend, type CreateEmailOptions } from "resend"

let resendClient: Resend | null = null

export function hasResendApiKey() {
  return Boolean(process.env.RESEND_API_KEY)
}

export function getEmailFrom() {
  const emailFrom = process.env.EMAIL_FROM

  if (!emailFrom) {
    throw new Error("EMAIL_FROM is required to send email")
  }

  return emailFrom
}

function getResendClient() {
  const resendApiKey = process.env.RESEND_API_KEY

  if (!resendApiKey) {
    throw new Error("RESEND_API_KEY is required to send email")
  }

  if (!resendClient) {
    resendClient = new Resend(resendApiKey)
  }

  return resendClient
}

export async function sendEmail(options: CreateEmailOptions) {
  const { data, error } = await getResendClient().emails.send(options)

  if (error) {
    throw new Error(error.message)
  }

  return data
}
