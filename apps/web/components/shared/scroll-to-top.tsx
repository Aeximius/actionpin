"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ScrollToTop = () => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const toggleVisibility = () => {
            if (window.scrollY > 300) {
                setIsVisible(true);
            } else {
                setIsVisible(false);
            }
        };

        window.addEventListener("scroll", toggleVisibility, { passive: true });
        return () => window.removeEventListener("scroll", toggleVisibility);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.8 }}
                    transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                    className="fixed bottom-6 right-6 z-50"
                >
                    <div className="relative p-[1.5px] rounded-full overflow-hidden group">
                        <span className="absolute inset-0 rounded-full pointer-events-none overflow-hidden z-0">
                            <span className="absolute -inset-full animate-spin animation-duration-[4s] bg-[conic-gradient(from_0deg,var(--color-theme-primary)_0deg,var(--color-theme-primary)_40deg,transparent_60deg)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        </span>
                        
                        <Button
                            onClick={scrollToTop}
                            size="icon"
                            variant="outline"
                            className={cn(
                                "h-12 w-12 rounded-full shadow-2xl transition-all duration-300",
                                "bg-background/80 backdrop-blur-xl border-border/50",
                                "hover:bg-muted relative z-10"
                            )}
                        >
                            <ArrowUp className="h-6 w-6 text-foreground group-hover:text-theme-primary transition-all duration-300 group-hover:-translate-y-1" />
                            <span className="sr-only">Scroll to top</span>
                        </Button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ScrollToTop;
