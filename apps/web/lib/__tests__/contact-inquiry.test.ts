import { describe, expect, it } from "vitest"

import {
  getEmptyContactInquiry,
  validateContactInquiry,
} from "../contact-inquiry"

describe("contact inquiry validation", () => {
  it("normalizes valid contact inquiries", () => {
    const result = validateContactInquiry({
      name: "  Ada Lovelace  ",
      team: "  6 engineers  ",
      email: "  ADA@EXAMPLE.COM  ",
      message: "  We want to secure release workflows.  ",
    })

    expect(result).toEqual({
      success: true,
      data: {
        name: "Ada Lovelace",
        team: "6 engineers",
        email: "ada@example.com",
        message: "We want to secure release workflows.",
      },
    })
  })

  it("rejects missing and malformed fields", () => {
    const result = validateContactInquiry(getEmptyContactInquiry())

    expect(result).toEqual({
      success: false,
      errors: {
        name: "Enter your full name.",
        team: "Enter your team size or role.",
        email: "Enter a valid work email.",
        message: "Tell us a bit more about the workflows.",
      },
    })
  })

  it("rejects oversized fields", () => {
    const result = validateContactInquiry({
      name: "a".repeat(121),
      team: "a".repeat(121),
      email: `${"a".repeat(245)}@example.com`,
      message: "a".repeat(2001),
    })

    expect(result).toEqual({
      success: false,
      errors: {
        name: "Name must be 120 characters or fewer.",
        team: "Team details must be 120 characters or fewer.",
        email: "Email must be 254 characters or fewer.",
        message: "Message must be 2,000 characters or fewer.",
      },
    })
  })
})
