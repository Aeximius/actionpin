import { describe, expect, it } from "vitest"

import { getNavbarPrimaryAction } from "../navbar-auth"

describe("getNavbarPrimaryAction", () => {
  it("returns the dashboard CTA for authenticated users", () => {
    expect(getNavbarPrimaryAction(true)).toEqual({
      href: "/dashboard",
      label: "Dashboard",
    })
  })

  it("returns the install CTA for unauthenticated users", () => {
    expect(getNavbarPrimaryAction(false)).toEqual({
      href: "/install",
      label: "Install GitHub App",
    })
  })
})
