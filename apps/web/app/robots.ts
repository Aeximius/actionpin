import type { MetadataRoute } from "next"

import { siteUrl } from "./site-metadata"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/activity",
        "/billing",
        "/connect",
        "/dashboard",
        "/findings",
        "/onboarding",
        "/policies",
        "/repositories",
        "/sign-in",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  }
}
