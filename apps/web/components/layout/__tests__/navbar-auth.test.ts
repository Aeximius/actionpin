import { describe, expect, it } from "vitest"

import { getNavbarPrimaryAction } from "../navbar-auth"

describe("getNavbarPrimaryAction", () => {
  it("returns the dashboard CTA for authenticated users", () => {
    expect(getNavbarPrimaryAction(true)).toEqual({
      href: "/dashboard",
      label: "Dashboard",
    })
  })

  it("returns the sign-in CTA for unauthenticated users", () => {
    expect(getNavbarPrimaryAction(false)).toEqual({
      href: "/sign-in",
      label: "Sign in",
    })
  })
})
