import { NextResponse } from "next/server"

import { validateContactInquiry } from "@/lib/contact-inquiry"
import { getEmailFrom, sendEmail } from "@/lib/resend"

const contactInquiryRecipient = "calinturcan@aeximius.com"

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function renderContactInquiryText({
  email,
  message,
  name,
  team,
}: {
  email: string
  message: string
  name: string
  team: string
}) {
  return [
    "New ActionPin contact inquiry",
    "",
    `Name: ${name}`,
    `Work email: ${email}`,
    `Team: ${team}`,
    "",
    "Workflow request:",
    message,
  ].join("\n")
}

function renderContactInquiryHtml({
  email,
  message,
  name,
  team,
}: {
  email: string
  message: string
  name: string
  team: string
}) {
  const escapedMessage = escapeHtml(message).replaceAll("\n", "<br />")

  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #20241f;">
      <h2 style="margin: 0 0 16px;">New ActionPin contact inquiry</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Work email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Team:</strong> ${escapeHtml(team)}</p>
      <p><strong>Workflow request:</strong></p>
      <p>${escapedMessage}</p>
    </div>
  `
}

async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  const body = await readJson(request)
  const validation = validateContactInquiry(body)

  if (!validation.success) {
    return NextResponse.json(
      { error: "Invalid contact inquiry", errors: validation.errors },
      { status: 400 }
    )
  }

  const inquiry = validation.data

  try {
    await sendEmail({
      from: getEmailFrom(),
      to: contactInquiryRecipient,
      replyTo: inquiry.email,
      subject: `ActionPin inquiry from ${inquiry.name}`,
      text: renderContactInquiryText(inquiry),
      html: renderContactInquiryHtml(inquiry),
      tags: [{ name: "category", value: "contact-inquiry" }],
    })
  } catch (error) {
    console.error("Failed to send contact inquiry", error)
    return NextResponse.json(
      { error: "Unable to send contact inquiry" },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true })
}
