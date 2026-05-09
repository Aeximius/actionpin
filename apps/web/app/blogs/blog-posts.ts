import { getAllPosts, getPostBySlug, getPostSlugs } from "@/lib/markdown"

export type BlogPostSummary = {
  coverImage: string
  date: string
  detail: string
  excerpt: string
  slug: string
  tag: string
  title: string
}

export type BlogPost = BlogPostSummary & {
  author: string
  content: string
}

const summaryFields = [
  "title",
  "date",
  "excerpt",
  "coverImage",
  "slug",
  "detail",
  "tag",
]

function asString(value: unknown) {
  return typeof value === "string" ? value : String(value ?? "")
}

function toBlogPostSummary(item: Record<string, unknown>): BlogPostSummary {
  return {
    coverImage: asString(item.coverImage),
    date: asString(item.date),
    detail: asString(item.detail),
    excerpt: asString(item.excerpt),
    slug: asString(item.slug),
    tag: asString(item.tag),
    title: asString(item.title),
  }
}

export function getBlogPosts(): BlogPostSummary[] {
  return getAllPosts(summaryFields).map((item) =>
    toBlogPostSummary(item as Record<string, unknown>)
  )
}

export function getBlogSlugs() {
  return getPostSlugs().map((slug) => ({
    slug: slug.replace(/\.mdx$/, ""),
  }))
}

export function getBlogPost(slug: string): BlogPost | null {
  try {
    const post = getPostBySlug(slug, [
      ...summaryFields,
      "author",
      "content",
    ]) as Record<string, unknown>

    if (!post.title) {
      return null
    }

    return {
      ...toBlogPostSummary(post),
      author: asString(post.author),
      content: asString(post.content),
    }
  } catch {
    return null
  }
}

export function getRelatedBlogPosts(slug: string, limit = 3) {
  return getBlogPosts()
    .filter((post) => post.slug !== slug)
    .slice(0, limit)
}
