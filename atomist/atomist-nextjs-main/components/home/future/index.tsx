"use client";

import { motion } from "motion/react";
import { Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useRef } from "react";
import Image from "next/image";

const FutureAISection = () => {
    const [isPlaying, setIsPlaying] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    const handlePlay = () => {
        setIsPlaying(true);
        videoRef.current?.play();
    };

    const handleClose = () => {
        setIsPlaying(false);
        videoRef.current?.pause();
    };
    return (
        <section className="overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 ">
                <div className="border-x border-border">
                    <div className="flex flex-col gap-6 py-4 sm:py-10 lg:py-20 px-8 lg:px-12">
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5 }}
                            className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground max-w-2xl"
                        >
                            We building{" "}
                            <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">future of AI</span>
                        </motion.h2>
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="text-lg text-muted-foreground leading-relaxed max-w-xl"
                        >
                            Design decisions don&apos;t happen in isolation. Lovart unifies color, layout,
                            and voice into a cohesive brand world, built to scale.
                        </motion.p>
                    </div>
                    <div className="border-t border-border">
                        <div className="relative max-w-7xl mx-auto overflow-hidden aspect-16/7">
                            {/* Banner Image */}
                            <Image
                                src="/images/hero-13-bg.webp"
                                alt="Video banner"
                                width={1280}
                                height={720}
                                className={`object-cover transition-opacity duration-500 ease-in-out w-full h-full ${isPlaying ? "opacity-0" : "opacity-100"}`}
                            />

                            {/* Video */}
                            <video
                                ref={videoRef}
                                src="https://images.shadcnspace.com/assets/hero-img/hero-13-video.mp4"
                                loop
                                playsInline
                                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${isPlaying ? "opacity-100" : "opacity-0"}`}
                            />

                            {/* Play Button */}
                            {!isPlaying && (
                                <Button
                                    onClick={handlePlay}
                                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 lg:h-22 lg:w-22 h-15 w-15 rounded-full cursor-pointer bg-white/10 hover:bg-white/10 transition hover:scale-105"
                                >
                                    <Play className="lg:size-8 size-5 text-white" fill="white" />
                                </Button>
                            )}

                            {/* Close Button */}
                            {isPlaying && (
                                <Button
                                    onClick={handleClose}
                                    className="absolute right-6 top-6 z-10 h-10 w-10 rounded-full bg-black/60 hover:bg-black/80 cursor-pointer"
                                >
                                    <X className="size-5 text-white" />
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default FutureAISection;
