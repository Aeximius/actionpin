"use client";

import { useEffect, useState, useRef } from "react";
import { Palette, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

export function ThemeColorPicker() {
    const [color, setColor] = useState<string>("#FF9F64");
    const [showPresets, setShowPresets] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const presets = [
        "#FF9F64", // Default
        "#3B82F6", // Blue
        "#10B981", // Green
        "#8B5CF6", // Purple
    ];

    useEffect(() => {
        const savedColor = localStorage.getItem("theme-primary");
        if (savedColor) {
            updateTheme(savedColor);
        } else {
            const root = document.documentElement;
            const initialColor = getComputedStyle(root).getPropertyValue("--theme-primary").trim();
            if (initialColor.startsWith("#")) {
                setColor(initialColor);
            }
        }

        // Click outside listener
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setShowPresets(false);
            }
        };

        if (showPresets) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showPresets]);

    const updateTheme = (newColor: string) => {
        setColor(newColor);
        document.documentElement.style.setProperty("--theme-primary", newColor);
        document.documentElement.style.setProperty("--color-theme-primary", newColor);
        localStorage.setItem("theme-primary", newColor);
    };

    const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        updateTheme(e.target.value);
    };

    const resetTheme = () => {
        localStorage.removeItem("theme-primary");
        window.location.reload();
    };

    return (
        <div className="relative flex items-center gap-1" ref={containerRef}>
            <div className="relative group">
                <Button
                    variant="outline"
                    size="icon"
                    className="w-9 h-9 rounded-lg border-border bg-background hover:bg-muted relative overflow-hidden transition-all duration-300 hover:scale-105 active:scale-95"
                    onClick={() => setShowPresets(!showPresets)}
                >
                    <Palette className="h-[1.2rem] w-[1.2rem] text-foreground" />
                    <motion.div
                        className="absolute bottom-1 right-1 w-2 h-2 rounded-full border border-white/50 dark:border-black/50 pointer-events-none"
                        animate={{ backgroundColor: color }}
                    />
                </Button>
            </div>

            <AnimatePresence>
                {showPresets && (
                    <motion.div
                        initial={{ opacity: 0, x: -10, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -10, scale: 0.95 }}
                        className="absolute top-10 right-0 z-50 p-3 bg-background backdrop-blur-xl border border-border rounded-xl shadow-2xl min-w-[200px]"
                    >
                        <div className="flex flex-col gap-3">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
                                Theme Color
                            </div>

                            <div className="grid grid-cols-5 gap-2">
                                {presets.map((p) => (
                                    <button
                                        key={p}
                                        onClick={() => updateTheme(p)}
                                        className={cn(
                                            "w-6 h-6 rounded-full border border-white/20 transition-transform hover:scale-110 active:scale-90",
                                            color === p && "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                                        )}
                                        style={{ backgroundColor: p }}
                                    />
                                ))}
                                <div className="relative w-6 h-6 rounded-full border border-dashed border-muted-foreground overflow-hidden hover:scale-110 transition-transform">
                                    <input
                                        type="color"
                                        value={color}
                                        onChange={handleColorChange}
                                        className="absolute inset-0 opacity-0 cursor-pointer scale-150"
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-[8px] font-bold">
                                        +
                                    </div>
                                </div>
                            </div>

                            <div className="h-px bg-border my-1" />

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={resetTheme}
                                className="w-full justify-start gap-2 h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <RotateCcw className="w-3 h-3" />
                                Reset to default
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
