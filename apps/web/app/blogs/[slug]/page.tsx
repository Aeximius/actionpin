import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"

import CTA from "@/components/shadcn-space/blocks/cta-01/cta"
import Footer from "@/components/layout/footer"
import Navbar from "@/components/layout/navbar"
import Spacer from "@/components/shared/spacer"
import { Badge } from "@/components/ui/badge"
import { navigationData } from "@/components/data/data"
import markdownToHtml from "@/lib/markdownToHtml"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

import {
  getBlogPost,
  getBlogSlugs,
  getRelatedBlogPosts,
  type BlogPostSummary,
} from "../blog-posts"
import { siteName, siteUrl } from "@/app/site-metadata"

type BlogPostPageProps = {
  params: Promise<{
    slug: string
  }>
}

export function generateStaticParams() {
  return getBlogSlugs()
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const data = await params
  const post = getBlogPost(data.slug)

  if (!post) {
    return {
      title: "Not Found",
      description: "No blog article has been found",
      robots: {
        index: false,
        follow: false,
        nocache: false,
        googleBot: {
          index: false,
          follow: false,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
    }
  }

  const description = post.detail || post.excerpt
  const path = `/blogs/${post.slug}`

  return {
    title: post.title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: post.title,
      description,
      url: path,
      siteName,
      type: "article",
      publishedTime: post.date,
      authors: [post.author || siteName],
      tags: [post.tag],
      images: [
        {
          url: post.coverImage,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [post.coverImage],
    },
  }
}

export default async function Post({ params }: BlogPostPageProps) {
  const data = await params
  const post = getBlogPost(data.slug)

  if (!post) {
    notFound()
  }

  const relatedPosts = getRelatedBlogPosts(post.slug)
  const content = await markdownToHtml(post.content)
  const articleUrl = new URL(`/blogs/${post.slug}`, siteUrl).toString()
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.detail || post.excerpt,
    image: new URL(post.coverImage, siteUrl).toString(),
    datePublished: post.date,
    author: {
      "@type": "Organization",
      name: post.author || siteName,
    },
    publisher: {
      "@type": "Organization",
      name: siteName,
      url: siteUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar navigationData={navigationData} />
      <main>
        <section>
          <div className="relative z-1 mx-auto w-full max-w-7xl px-4">
            <div className="flex w-full flex-col items-start justify-between gap-6 border-x border-b px-8 py-10 lg:px-12">
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink render={<Link href="/" />}>
                      Home
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink render={<Link href="/blogs" />}>
                      Resources
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="max-w-[200px] truncate md:max-w-none">
                      {post.title}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="outline">{post.tag}</Badge>
                <span className="text-sm text-muted-foreground">
                  {post.date}
                </span>
              </div>
              <h1 className="relative max-w-4xl text-3xl font-medium tracking-normal sm:text-4xl md:text-5xl lg:text-6xl">
                <span className="bg-[linear-gradient(90deg,var(--foreground)_0%,var(--theme-primary)_100%)] bg-clip-text text-transparent">
                  {post.title}
                </span>
              </h1>
              <p className="max-w-3xl text-lg leading-8 text-muted-foreground">
                {post.detail}
              </p>
            </div>
          </div>
        </section>
        <section className="relative">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4">
            <div className="w-full border-x p-8 lg:p-12">
              <div className="mb-8 overflow-hidden rounded-md">
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  width={1170}
                  height={500}
                  style={{ height: "500px" }}
                  className="w-full object-cover"
                  quality={100}
                  priority
                />
              </div>
              <div className="mx-auto mb-8 max-w-5xl">
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span>{post.author}</span>
                </div>
              </div>
              <div className="blog-details markdown mx-auto max-w-5xl">
                <div dangerouslySetInnerHTML={{ __html: content }}></div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4">
          <div className="border-x px-8 py-10 lg:px-12">
            <CTA
              ctaHref="/pricing"
              ctaLabel="Scan GitHub Actions"
              description="Use action pin to find unpinned actions, broad token permissions, risky pull request triggers, and workflow security issues before they merge."
              eyebrow="From guide to guardrail"
              title="Apply this checklist to your repositories"
            />
          </div>
        </section>

        {relatedPosts.length > 0 ? (
          <section className="mx-auto max-w-7xl px-4">
            <div className="border-x px-8 py-10 lg:px-12">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                    Related Guides
                  </p>
                  <h2 className="mt-3 text-2xl font-semibold">
                    Keep hardening GitHub Actions
                  </h2>
                </div>
                <Link
                  href="/blogs"
                  className="hidden items-center gap-2 text-sm font-medium text-primary sm:flex"
                  prefetch={false}
                >
                  View all
                  <ArrowRight className="size-4" />
                </Link>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                {relatedPosts.map((relatedPost) => (
                  <RelatedPostCard key={relatedPost.slug} post={relatedPost} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
        <Spacer />
      </main>
      <Footer />
    </>
  )
}

function RelatedPostCard({ post }: { post: BlogPostSummary }) {
  return (
    <Card className="rounded-md transition-colors hover:bg-muted/35">
      <CardHeader>
        <Badge variant="outline" className="mb-2 w-fit">
          {post.tag}
        </Badge>
        <CardTitle className="text-lg leading-snug">
          <Link href={`/blogs/${post.slug}`} prefetch={false}>
            {post.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-muted-foreground">{post.detail}</p>
      </CardContent>
    </Card>
  )
}
