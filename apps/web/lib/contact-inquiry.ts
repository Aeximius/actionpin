export const contactInquiryFields = [
  "name",
  "team",
  "email",
  "message",
] as const

export type ContactInquiryField = (typeof contactInquiryFields)[number]

export type ContactInquiry = Record<ContactInquiryField, string>

export type ContactInquiryErrors = Partial<Record<ContactInquiryField, string>>

type ContactInquiryValidationResult =
  | { success: true; data: ContactInquiry }
  | { success: false; errors: ContactInquiryErrors }

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function getEmptyContactInquiry(): ContactInquiry {
  return {
    name: "",
    team: "",
    email: "",
    message: "",
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function normalizeField(
  input: Record<string, unknown>,
  field: ContactInquiryField
) {
  const value = input[field]
  return typeof value === "string" ? value.trim() : ""
}

export function validateContactInquiry(
  input: unknown
): ContactInquiryValidationResult {
  const rawInput = isRecord(input) ? input : {}
  const data: ContactInquiry = {
    name: normalizeField(rawInput, "name"),
    team: normalizeField(rawInput, "team"),
    email: normalizeField(rawInput, "email").toLowerCase(),
    message: normalizeField(rawInput, "message"),
  }
  const errors: ContactInquiryErrors = {}

  if (data.name.length < 2) {
    errors.name = "Enter your full name."
  } else if (data.name.length > 120) {
    errors.name = "Name must be 120 characters or fewer."
  }

  if (!data.team) {
    errors.team = "Enter your team size or role."
  } else if (data.team.length > 120) {
    errors.team = "Team details must be 120 characters or fewer."
  }

  if (!emailPattern.test(data.email)) {
    errors.email = "Enter a valid work email."
  } else if (data.email.length > 254) {
    errors.email = "Email must be 254 characters or fewer."
  }

  if (data.message.length < 10) {
    errors.message = "Tell us a bit more about the workflows."
  } else if (data.message.length > 2000) {
    errors.message = "Message must be 2,000 characters or fewer."
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors }
  }

  return { success: true, data }
}
