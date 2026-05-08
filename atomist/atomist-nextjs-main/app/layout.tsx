import type { Metadata } from "next";
import Footer from "@/components/layout/footer";
import Navbar from "@/components/layout/navbar";
import ScrollToTop from "@/components/shared/scroll-to-top";
import { navigationData } from "@/components/data/data";
import { Google_Sans } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils";
import "./globals.css"

export const metadata: Metadata = {
  title: "Atomist - Premium UI Design for Modern SaaS",
  description: "Unifying color, layout, and voice into a cohesive brand world. Experience the future of AI-driven design systems and modern web development with Atomist.",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://atomist-nextjs-shadcn.vercel.app",
    title: "Atomist - Future of AI-Driven Design Systems",
    description: "Design decisions don't happen in isolation. Atomist unifies brand identity into a cohesive world, built to scale.",
    siteName: "Atomist",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Atomist UI Kit",
      },
    ],
  },
};

const font = Google_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", font.variable, "font-sans", font.variable)}
    >
      <body>
        <ThemeProvider>
          <Navbar navigationData={navigationData} />
          {children}
          <ScrollToTop />
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
