import type { Metadata } from "next"

export const siteName = "action pin"
export const siteUrl = process.env.APP_URL ?? "https://actionpin.dev"
export const repositoryUrl = "https://github.com/Aeximius/actionpin"
export const defaultTitle =
  "GitHub Actions Security Scanner & Hardening for Small Teams"
export const defaultDescription =
  "Scan GitHub Actions workflows for SHA pinning, token permissions, pull_request_target risk, and other workflow security issues. Open reviewable fix PRs and block unsafe workflow changes before they merge."

export function buildPageMetadata({
  title,
  description,
  path,
}: {
  title: string
  description: string
  path: string
}): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName,
      type: "website",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: `${siteName} open graph image`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
  }
}

export function buildNoIndexMetadata({
  title,
  description,
}: {
  title: string
  description: string
}): Metadata {
  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  }
}
