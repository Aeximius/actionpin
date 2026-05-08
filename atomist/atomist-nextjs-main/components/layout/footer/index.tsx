import Logo from "@/assets/logo/logo";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import SubFooter from "@/components/layout/footer/subfooter";
import { Linkedin, Twitter, Instagram, Youtube } from "lucide-react";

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
    title: "Home",
    links: [
      {
        title: "Home",
        href: "#",
      },
      {
        title: "About",
        href: "#about",
      },
      {
        title: "Services",
        href: "#services",
      },
      {
        title: "Case studies",
        href: "#blogs",
      },
      {
        title: "Pricing",
        href: "#pricing",
      },
    ],
  },
  {
    title: "Products",
    links: [
      {
        title: "Intelligence",
        href: "#",
      },
      {
        title: "Design Systems",
        href: "#",
      },
      {
        title: "Automation",
        href: "#",
      },
      {
        title: "Infrastructure",
        href: "#",
      },
      {
        title: "Optimization",
        href: "#",
      },
    ],
  },
  {
    title: "Services",
    links: [
      {
        title: "Tax Filing Services",
        href: "#",
      },
      {
        title: "Compliance Management",
        href: "#",
      },
      {
        title: "Delaware Franchise Tax Support",
        href: "#",
      },
      {
        title: "1099 Filing Services",
        href: "#",
      },
      {
        title: "Advisory & Consultation",
        href: "#",
      },
      {
        title: "Dedicated Support",
        href: "#",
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
                <Link href="#">
                  <Logo />
                </Link>
                <div className="flex gap-6">
                  <Link href="#" className="text-muted-foreground hover:text-foreground duration-200">
                    <span className="sr-only">Linkedin</span>
                    <Linkedin className="w-5 h-5" />
                  </Link>
                  <Link href="#" className="text-muted-foreground hover:text-foreground duration-200">
                    <span className="sr-only">Twitter</span>
                    <Twitter className="w-5 h-5" />
                  </Link>
                  <Link href="#" className="text-muted-foreground hover:text-foreground duration-200">
                    <span className="sr-only">Instagram</span>
                    <Instagram className="w-5 h-5" />
                  </Link>
                  <Link href="#" className="text-muted-foreground hover:text-foreground duration-200">
                    <span className="sr-only">Youtube</span>
                    <Youtube className="w-5 h-5" />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-7 col-span-12 grid grid-cols-2 sm:grid-cols-3 gap-y-6">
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
            <div className="flex items-center justify-between md:flex-nowrap flex-wrap gap-6">
              <div className="flex sm:items-center items-start sm:flex-row flex-col gap-6">
                <Link
                  href="#"
                  className="text-muted-foreground text-base font-normal hover:text-theme-primary duration-200"
                >
                  Terms & Conditions
                </Link>
                <Link
                  href="#"
                  className="text-muted-foreground text-base font-normal hover:text-theme-primary duration-200"
                >
                  Privacy policy
                </Link>
              </div>
              <p className="text-base font-normal text-muted-foreground">
                ©2026 Atomist, All rights reserved.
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
