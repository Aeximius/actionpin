"use client";
import { useEffect, useState } from "react";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import BlogCard from "./blogCard";

interface Blog {
    title: string;
    date: string;
    excerpt: string;
    coverImage: string;
    slug: string;
    detail: string;
    tag: string;
}

const BlogContent = ({ posts }: { posts: Blog[] }) => {
    const [api, setApi] = useState<CarouselApi>();
    const [current, setCurrent] = useState(0);
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (!api) {
            return;
        }
        setCount(api.scrollSnapList().length);
        setCurrent(api.selectedScrollSnap() + 1);
        api.on("select", () => {
            setCurrent(api.selectedScrollSnap() + 1);
        });
        const intervalId = setInterval(() => {
            if (api.canScrollNext()) {
                api.scrollNext();
            } else {
                api.scrollTo(0);
            }
        }, 3000);
        return () => {
            clearInterval(intervalId);
        };
    }, [api]);

    return (
        <section id="blogs" className="scroll-mt-16">
            <div className="max-w-7xl mx-auto px-4">
                <div className="border-x border-border">
                    <div className="py-4 sm:py-10 lg:py-20 px-8 lg:px-12">
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-medium text-foreground">
                            Featured{" "}
                            <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                                resources & updates
                            </span>
                        </h2>
                    </div>
                    <div>
                        <Carousel setApi={setApi} opts={{ align: "start", loop: false }} className="w-full">
                            <CarouselContent className="flex ml-0">
                                {posts?.map((item, index) => {
                                    return (
                                        <CarouselItem key={index} className="pl-0 mr-6 last:mr-0 basis-full sm:max-w-[365px] w-full">
                                            <BlogCard blog={item} />
                                        </CarouselItem>
                                    )
                                })}
                            </CarouselContent>
                        </Carousel>
                    </div>
                    <div className="border-border px-4 sm:px-7 lg:px-16 py-8 flex justify-center">
                        <div className="flex items-center gap-1.5">
                            {Array.from({ length: count }).map((_, index) => (
                                <button
                                    key={index}
                                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${current === index + 1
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

export default BlogContent;
