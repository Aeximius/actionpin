export type NavbarPrimaryAction = {
  href: "/dashboard" | "/install"
  label: "Dashboard" | "Install GitHub App"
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
    href: "/install",
    label: "Install GitHub App",
  }
}
