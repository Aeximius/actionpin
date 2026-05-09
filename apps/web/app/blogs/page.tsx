import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  BookOpenCheck,
  GitPullRequestArrow,
  ShieldCheck,
} from "lucide-react"

import CTA from "@/components/shadcn-space/blocks/cta-01/cta"
import { Badge } from "@/components/ui/badge"
import { navigationData } from "@/components/data/data"
import Footer from "@/components/layout/footer"
import Navbar from "@/components/layout/navbar"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

import { getBlogPosts } from "./blog-posts"
import { siteName, siteUrl } from "../site-metadata"

export const metadata: Metadata = {
  title: "GitHub Actions Security Blog",
  description:
    "Practical GitHub Actions security guides covering SHA pinning, token permissions, pull_request_target risk, workflow scanning, and CI/CD hardening for small teams.",
  alternates: {
    canonical: "/blogs",
  },
  keywords: [
    "github actions security blog",
    "github actions security best practices",
    "github actions permissions",
    "github actions sha pinning",
    "pull_request_target security",
    "github workflow security checklist",
  ],
  openGraph: {
    title: "GitHub Actions Security Blog",
    description:
      "Practical guides for securing GitHub Actions workflows, reducing CI/CD supply-chain risk, and hardening pull request guardrails.",
    url: "/blogs",
    siteName,
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${siteName} GitHub Actions security blog`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Actions Security Blog",
    description:
      "Guides for SHA pinning, GitHub Actions permissions, pull_request_target risk, and workflow security hardening.",
    images: ["/og-image.png"],
  },
}

const topicCards = [
  {
    description: "Pin third-party actions to immutable commit SHAs.",
    icon: ShieldCheck,
    title: "Supply-chain hardening",
  },
  {
    description: "Reduce broad write access in workflow tokens.",
    icon: GitPullRequestArrow,
    title: "Workflow permissions",
  },
  {
    description: "Review risky triggers before workflow changes merge.",
    icon: BookOpenCheck,
    title: "Pull request guardrails",
  },
]

export default function BlogsPage() {
  const posts = getBlogPosts()
  const featuredPost = posts[0]
  const secondaryPosts = posts.slice(1)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "action pin GitHub Actions Security Blog",
    description: "GitHub Actions security guides for small engineering teams.",
    url: new URL("/blogs", siteUrl).toString(),
    publisher: {
      "@type": "Organization",
      name: siteName,
      url: siteUrl,
    },
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.detail || post.excerpt,
      datePublished: post.date,
      url: new URL(`/blogs/${post.slug}`, siteUrl).toString(),
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar navigationData={navigationData} />
      <main>
        <section className="border-b border-border">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:py-20 lg:grid-cols-[1fr_0.8fr]">
            <div className="flex max-w-3xl flex-col justify-center">
              <Badge variant="outline" className="mb-5 w-fit">
                GitHub Actions Security Blog
              </Badge>
              <h1 className="text-4xl leading-tight font-semibold text-foreground sm:text-5xl">
                Guides for securing GitHub Actions workflows
              </h1>
              <p className="mt-5 text-lg leading-8 text-muted-foreground">
                Practical articles on SHA pinning, GitHub Actions permissions,
                pull_request_target risk, workflow security scanning, and CI/CD
                hardening for small engineering teams.
              </p>
            </div>

            <div className="grid gap-3">
              {topicCards.map((topic) => (
                <Card key={topic.title} className="rounded-md">
                  <CardHeader className="flex-row items-start gap-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-muted">
                      <topic.icon className="size-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{topic.title}</CardTitle>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {topic.description}
                      </p>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {featuredPost ? (
          <section className="border-b border-border">
            <div className="mx-auto max-w-7xl px-4 py-12">
              <Link
                href={`/blogs/${featuredPost.slug}`}
                className="grid gap-8 rounded-md border bg-card transition-colors hover:bg-muted/35 lg:grid-cols-[0.95fr_1.05fr]"
                prefetch={false}
              >
                <div className="relative min-h-72 overflow-hidden rounded-l-md">
                  <Image
                    src={featuredPost.coverImage}
                    alt={featuredPost.title}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    priority
                  />
                </div>
                <div className="flex flex-col justify-center p-6 md:p-10">
                  <Badge variant="secondary" className="w-fit">
                    Featured Guide
                  </Badge>
                  <h2 className="mt-5 text-3xl leading-tight font-semibold text-foreground">
                    {featuredPost.title}
                  </h2>
                  <p className="mt-4 text-base leading-7 text-muted-foreground">
                    {featuredPost.detail}
                  </p>
                  <div className="mt-6 flex items-center gap-2 text-sm font-medium text-primary">
                    Read the guide
                    <ArrowRight className="size-4" />
                  </div>
                </div>
              </Link>
            </div>
          </section>
        ) : null}

        <section>
          <div className="mx-auto max-w-7xl px-4 py-12">
            <div className="mb-8 max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                All Resources
              </p>
              <h2 className="mt-3 text-3xl font-semibold">
                GitHub Actions hardening articles
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {secondaryPosts.map((post) => (
                <ArticleCard key={post.slug} post={post} />
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-14">
          <CTA
            ctaHref="/pricing"
            ctaLabel="Start scanning workflows"
            description="Use action pin to find GitHub Actions security issues, open reviewable fixes, and block risky workflow changes before they merge."
            eyebrow="GitHub-native hardening"
            title="Turn the checklist into pull request guardrails"
          />
        </section>
      </main>
      <Footer />
    </>
  )
}

function ArticleCard({
  post,
}: {
  post: ReturnType<typeof getBlogPosts>[number]
}) {
  return (
    <Card className="overflow-hidden rounded-md transition-colors hover:bg-muted/35">
      <Link href={`/blogs/${post.slug}`} prefetch={false}>
        <div className="relative aspect-[16/9] overflow-hidden">
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            className="object-cover transition-transform duration-300 hover:scale-[1.03]"
            sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
          />
        </div>
      </Link>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <Badge variant="outline">{post.tag}</Badge>
          <span className="text-xs text-muted-foreground">{post.date}</span>
        </div>
        <CardTitle className="text-xl leading-snug">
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
