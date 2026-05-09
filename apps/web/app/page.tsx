import AboutUs from "@/components/home/about-us"
import Blog from "@/components/home/blog"
import Contact from "@/components/home/contact"
import CTA from "@/components/home/cta"
import Faq from "@/components/home/faq"
import Feature from "@/components/home/features"
import HeroSection from "@/components/home/hero"
import LogoCloud from "@/components/home/logo-cloud"
import Pricing from "@/components/home/pricing"
import Stats from "@/components/home/stats"
import Testimonial from "@/components/home/testimonial"
import Working from "@/components/home/working"
import { navigationData } from "@/components/data/data"
import Footer from "@/components/layout/footer"
import Navbar from "@/components/layout/navbar"
import ScrollToTop from "@/components/shared/scroll-to-top"
import Spacer from "@/components/shared/spacer"

import { buildPageMetadata } from "./site-metadata"

export const metadata = buildPageMetadata({
  title: "GitHub Actions Security Scanner & Hardening",
  description:
    "Install the action pin GitHub App to create your workspace, scan GitHub Actions workflows, review SHA pinning and token permission risks, and add GitHub-native PR guardrails.",
  path: "/",
})

export default function Page() {
  return (
    <>
      <Navbar navigationData={navigationData} />
      <HeroSection />
      <LogoCloud />
      <AboutUs />
      <Stats />
      <Spacer />
      <Feature />
      <Spacer />
      <Working />
      <Spacer />
      <Testimonial />
      <Spacer />
      <Pricing />
      <Spacer />
      <Blog />
      <Spacer />
      <Faq />
      <Spacer />
      <CTA />
      <Spacer />
      <Contact />
      <Spacer />
      <ScrollToTop />
      <Footer />
    </>
  )
}
