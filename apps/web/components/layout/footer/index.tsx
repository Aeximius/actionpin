import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import SubFooter from "@/components/layout/footer/subfooter";
import { BookOpen, Mail, ShieldCheck, WalletCards } from "lucide-react";
import NavbarBrand from "@/components/layout/navbar-brand";

type FooterLink = {
  title: string;
  href: string;
};

type FooterSection = {
  title: string;
  links: FooterLink[];
};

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
        title: "Sign in",
        href: "/sign-in",
      },
      {
        title: "Connect your GitHub account",
        href: "/connect",
      },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="bg-background">
      <div className="max-w-7xl px-4 mx-auto">
        <div className="border-x lg:pt-20 sm:pt-16 pt-8 px-8 lg:px-12">
          <div className="relative z-10 flex flex-col gap-12 sm:gap-20">
            <div className="grid grid-cols-12 gap-6">
              <div className="lg:col-span-5 col-span-12 flex flex-col justify-between gap-12 lg:gap-24">
                <Link href="/" prefetch={false}>
                  <NavbarBrand />
                </Link>
                <div className="max-w-md space-y-4">
                  <p className="text-base text-muted-foreground">
                    GitHub Actions security scanning and workflow hardening for
                    small engineering teams. action pin helps you review risky
                    workflow changes, tighten permissions, and ship safer CI/CD.
                  </p>
                  <div className="flex gap-6">
                    <Link href="mailto:sales@actionpin.dev" className="text-muted-foreground hover:text-foreground duration-200">
                      <span className="sr-only">Contact sales</span>
                      <Mail className="w-5 h-5" />
                    </Link>
                    <Link href="/pricing" className="text-muted-foreground hover:text-foreground duration-200">
                      <span className="sr-only">Pricing</span>
                      <WalletCards className="w-5 h-5" />
                    </Link>
                    <Link href="/blogs/blog_1" className="text-muted-foreground hover:text-foreground duration-200">
                      <span className="sr-only">Read the guides</span>
                      <BookOpen className="w-5 h-5" />
                    </Link>
                    <Link href="/sign-in" className="text-muted-foreground hover:text-foreground duration-200">
                      <span className="sr-only">Sign in</span>
                      <ShieldCheck className="w-5 h-5" />
                    </Link>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7 col-span-12 grid grid-cols-2 gap-y-6 sm:grid-cols-3">
                {footerSections.map(({ title, links }, index) => (
                  <div key={index} className="flex flex-col gap-6">
                    <h4 className="text-base font-semibold text-foreground whitespace-nowrap">
                      {title}
                    </h4>
                    <ul className="flex flex-col gap-4">
                      {links.map(({ title: linkTitle, href }) => (
                        <li key={linkTitle}>
                          <Link
                            href={href}
                            className="text-base font-normal text-muted-foreground hover:text-theme-primary transition-colors duration-200 whitespace-nowrap"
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
            <div className="flex items-center justify-between gap-6 flex-wrap">
              <div className="flex sm:items-center items-start sm:flex-row flex-col gap-6">
                <Link
                  href="/pricing"
                  className="text-muted-foreground text-base font-normal hover:text-theme-primary duration-200"
                >
                  Pricing
                </Link>
                <Link
                  href="/pricing#contact"
                  className="text-muted-foreground text-base font-normal hover:text-theme-primary duration-200"
                >
                  Contact
                </Link>
                <Link
                  href="/#faq"
                  className="text-muted-foreground text-base font-normal hover:text-theme-primary duration-200"
                >
                  FAQ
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
  );
};

export default Footer;
