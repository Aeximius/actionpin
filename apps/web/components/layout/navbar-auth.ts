export type NavbarPrimaryAction = {
  href: "/dashboard" | "/sign-in"
  label: "Dashboard" | "Sign in"
}

export function getNavbarPrimaryAction(
  isAuthenticated: boolean
): NavbarPrimaryAction {
  if (isAuthenticated) {
    return {
      href: "/dashboard",
      label: "Dashboard",
    }
  }

  return {
    href: "/sign-in",
    label: "Sign in",
  }
}
