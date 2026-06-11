import { Separator } from "@/components/ui/separator"
import Link from "next/link"
import SubFooter from "@/components/layout/footer/subfooter"
import { BookOpen, Mail, ShieldCheck, WalletCards } from "lucide-react"
import NavbarBrand from "@/components/layout/navbar-brand"
import { legalLinks } from "@/app/legal/legal-documents"
import { repositoryUrl } from "@/app/site-metadata"
import { FooterLegalLinks } from "@/components/shadcn-space/blocks/footer-05/footer"

type FooterLink = {
  title: string
  href: string
}

type FooterSection = {
  title: string
  links: FooterLink[]
}

const footerSections: FooterSection[] = [
  {
    title: "Product",
    links: [
      {
        title: "Home",
        href: "/",
      },
      {
        title: "How it works",
        href: "/#about",
      },
      {
        title: "Security checks",
        href: "/#services",
      },
      {
        title: "Pricing",
        href: "/pricing",
      },
      {
        title: "Common questions",
        href: "/#faq",
      },
    ],
  },
  {
    title: "Resources",
    links: [
      {
        title: "Getting started guide",
        href: "/blogs/blog_1",
      },
      {
        title: "Permissions guide",
        href: "/blogs/blog_2",
      },
      {
        title: "Version pinning guide",
        href: "/blogs/blog_3",
      },
      {
        title: "Safer pull request guide",
        href: "/blogs/blog_4",
      },
      {
        title: "Security checklist",
        href: "/blogs/blog_6",
      },
      {
        title: "Source code",
        href: repositoryUrl,
      },
    ],
  },
  {
    title: "Company",
    links: [
      {
        title: "Contact sales",
        href: "mailto:sales@actionpin.dev",
      },
      {
        title: "Support",
        href: "mailto:support@actionpin.dev",
      },
      {
        title: "Install GitHub App",
        href: "/install",
      },
      {
        title: "Sign in",
        href: "/sign-in",
      },
    ],
  },
]

const Footer = () => {
  return (
    <footer className="bg-background">
      <div className="mx-auto max-w-7xl px-4">
        <div className="border-x px-8 pt-8 sm:pt-16 lg:px-12 lg:pt-20">
          <div className="relative z-10 flex flex-col gap-12 sm:gap-20">
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-12 flex flex-col justify-between gap-12 lg:col-span-5 lg:gap-24">
                <Link href="/" prefetch={false}>
                  <NavbarBrand />
                </Link>
                <div className="max-w-md space-y-4">
                  <p className="text-base text-muted-foreground">
                    Install the GitHub App to create your action pin workspace,
                    scan risky workflow changes, tighten permissions, and ship
                    safer CI/CD.
                  </p>
                  <div className="flex gap-6">
                    <Link
                      href="mailto:sales@actionpin.dev"
                      className="text-muted-foreground duration-200 hover:text-foreground"
                    >
                      <span className="sr-only">Contact sales</span>
                      <Mail className="h-5 w-5" />
                    </Link>
                    <Link
                      href="/pricing"
                      className="text-muted-foreground duration-200 hover:text-foreground"
                    >
                      <span className="sr-only">Pricing</span>
                      <WalletCards className="h-5 w-5" />
                    </Link>
                    <Link
                      href="/blogs/blog_1"
                      className="text-muted-foreground duration-200 hover:text-foreground"
                    >
                      <span className="sr-only">Read the guides</span>
                      <BookOpen className="h-5 w-5" />
                    </Link>
                    <Link
                      href="/install"
                      className="text-muted-foreground duration-200 hover:text-foreground"
                    >
                      <span className="sr-only">Install GitHub App</span>
                      <ShieldCheck className="h-5 w-5" />
                    </Link>
                  </div>
                </div>
              </div>
              <div className="col-span-12 grid grid-cols-2 gap-y-6 sm:grid-cols-3 lg:col-span-7">
                {footerSections.map(({ title, links }, index) => (
                  <div key={index} className="flex flex-col gap-6">
                    <h4 className="text-base font-semibold whitespace-nowrap text-foreground">
                      {title}
                    </h4>
                    <ul className="flex flex-col gap-4">
                      {links.map(({ title: linkTitle, href }) => (
                        <li key={linkTitle}>
                          <Link
                            href={href}
                            className="text-base font-normal whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-theme-primary"
                          >
                            {linkTitle}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
            <Separator orientation="horizontal" />
            <FooterLegalLinks items={legalLinks} />
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                <Link
                  href="/pricing"
                  className="text-base font-normal text-muted-foreground duration-200 hover:text-theme-primary"
                >
                  Pricing
                </Link>
                <Link
                  href="/pricing#contact"
                  className="text-base font-normal text-muted-foreground duration-200 hover:text-theme-primary"
                >
                  Contact
                </Link>
                <Link
                  href="/#faq"
                  className="text-base font-normal text-muted-foreground duration-200 hover:text-theme-primary"
                >
                  FAQ
                </Link>
                <Link
                  href={repositoryUrl}
                  className="text-base font-normal text-muted-foreground duration-200 hover:text-theme-primary"
                  target="_blank"
                  rel="noreferrer"
                >
                  Source code
                </Link>
              </div>
              <p className="text-base font-normal text-muted-foreground">
                ©2026 action pin. GitHub Actions security for small teams.
              </p>
            </div>
          </div>
        </div>
      </div>
      <SubFooter />
    </footer>
  )
}

export default Footer
