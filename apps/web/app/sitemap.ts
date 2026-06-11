import type { MetadataRoute } from "next"

import { getBlogPosts } from "./blogs/blog-posts"
import { getLegalDocuments } from "./legal/legal-documents"
import { siteUrl } from "./site-metadata"

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: new URL("/", siteUrl).toString(),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: new URL("/pricing", siteUrl).toString(),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: new URL("/blogs", siteUrl).toString(),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ]

  const blogRoutes = getBlogPosts().map((post) => ({
    url: new URL(`/blogs/${post.slug}`, siteUrl).toString(),
    lastModified: post.date ? new Date(post.date) : now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }))

  const legalRoutes = getLegalDocuments().map((document) => ({
    url: new URL(document.path, siteUrl).toString(),
    lastModified: now,
    changeFrequency: "yearly" as const,
    priority: 0.4,
  }))

  return [...staticRoutes, ...blogRoutes, ...legalRoutes]
}
