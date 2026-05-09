"use client"
import { useEffect, useState } from "react"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel"
import BlogCard from "./blogCard"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Blog {
  title: string
  date: string
  excerpt: string
  coverImage: string
  slug: string
  detail: string
  tag: string
}

const BlogContent = ({ posts }: { posts: Blog[] }) => {
  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!api) {
      return
    }
    setCount(api.scrollSnapList().length)
    setCurrent(api.selectedScrollSnap() + 1)
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1)
    })
    const intervalId = setInterval(() => {
      if (api.canScrollNext()) {
        api.scrollNext()
      } else {
        api.scrollTo(0)
      }
    }, 3000)
    return () => {
      clearInterval(intervalId)
    }
  }, [api])

  return (
    <section id="blogs" className="scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4">
        <div className="border-x border-border">
          <div className="px-8 py-4 sm:py-10 lg:px-12 lg:py-20">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                  Resources
                </p>
                <h2 className="text-3xl font-medium text-foreground sm:text-4xl md:text-5xl">
                  Guides for{" "}
                  <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                    GitHub Actions security hardening
                  </span>
                </h2>
                <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
                  Learn how to review permissions, pin actions to full SHAs,
                  avoid risky pull_request_target patterns, and build workflow
                  guardrails your team can live with.
                </p>
              </div>
              <Button
                nativeButton={false}
                render={<Link href="/blogs" prefetch={false} />}
                variant="outline"
                className="h-auto w-fit px-5 py-3"
              >
                View all guides
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
          <div>
            <Carousel
              setApi={setApi}
              opts={{ align: "start", loop: false }}
              className="w-full"
            >
              <CarouselContent className="ml-0 flex">
                {posts?.map((item, index) => {
                  return (
                    <CarouselItem
                      key={index}
                      className="mr-6 w-full basis-full pl-0 last:mr-0 sm:max-w-[365px]"
                    >
                      <BlogCard blog={item} />
                    </CarouselItem>
                  )
                })}
              </CarouselContent>
            </Carousel>
          </div>
          <div className="flex justify-center border-border px-4 py-8 sm:px-7 lg:px-16">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: count }).map((_, index) => (
                <button
                  key={index}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                    current === index + 1
                      ? "w-12 bg-foreground"
                      : "w-2 bg-foreground/30 hover:bg-foreground/50"
                  }`}
                  onClick={() => api?.scrollTo(index)}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default BlogContent
