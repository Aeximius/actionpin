import HeroSection from "@/components/home/hero";
import Feature from "@/components/home/features";
import AboutUs from "@/components/home/about-us";
import Working from "@/components/home/working";
import Testimonial from "@/components/home/testimonial";
import Faq from "@/components/home/faq"
import Blog from "@/components/home/blog";
import Pricing from "@/components/home/pricing";
import LogoCloud from "@/components/home/logo-cloud";
import Stats from "@/components/home/stats";
import FutureAISection from "@/components/home/future";
import CTA from "@/components/home/cta";
import Spacer from "@/components/shared/spacer";
import Contact from "@/components/home/contact";

export default function Page() {
  return (
    <>
      <HeroSection />
      <LogoCloud />
      <AboutUs />
      <Stats />
      <Spacer />
      <Feature />
      <Spacer />
      <FutureAISection />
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
    </>
  )
}