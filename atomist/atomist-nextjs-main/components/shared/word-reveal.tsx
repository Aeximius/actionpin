"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

interface WordRevealProps {
    text: string;
    className?: string;
}

const WordReveal = ({ text, className }: WordRevealProps) => {
    const targetRef = useRef<HTMLParagraphElement>(null);
    
    // We use the paragraph itself as the target
    // The offset ["start 90%", "start 50%"] means the animation 
    // happens when the top of the paragraph moves between 90% and 50% of the viewport height.
    const { scrollYProgress } = useScroll({
        target: targetRef,
        offset: ["start 90%", "start 50%"],
    });

    const words = text.split(/\s+/);

    return (
        <p 
            ref={targetRef}
            className={cn(
                "flex flex-wrap justify-center font-medium",
                className
            )}
        >
            {words.map((word, i) => {
                const start = i / words.length;
                const end = (i + 1) / words.length;
                return (
                    <Word key={i} progress={scrollYProgress} range={[start, end]}>
                        {word}
                    </Word>
                );
            })}
        </p>
    );
};

interface WordProps {
    children: React.ReactNode;
    progress: any;
    range: [number, number];
}

const Word = ({ children, progress, range }: WordProps) => {
    const opacity = useTransform(progress, range, [0.2, 1]);
    
    return (
        <span className="relative mx-1">
            <motion.span 
                style={{ opacity }} 
                className="text-foreground"
            >
                {children}
            </motion.span>
        </span>
    );
};

export default WordReveal;
