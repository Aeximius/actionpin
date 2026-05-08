"use client";

import React, { useRef, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { motion, useMotionValue, useSpring } from "motion/react";

interface DotBackgroundProps {
  children: React.ReactNode;
  className?: string;
  showCursorGlow?: boolean;
}

const DotBackground = ({ 
  children, 
  className,
  showCursorGlow = false 
}: DotBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const [isMouseInside, setIsMouseInside] = useState(false);

  // Motion values for smooth glow following
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { damping: 25, stiffness: 300 };
  const mouseXSpring = useSpring(mouseX, springConfig);
  const mouseYSpring = useSpring(mouseY, springConfig);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let dots: { x: number; y: number; phase: number; speed: number }[] = [];
    const gap = 24;

    // Detect theme color once or when it might change
    let dotColor = "var(--color-theme-primary)";
    const updateThemeColor = () => {
      if (colorRef.current) {
        dotColor = getComputedStyle(colorRef.current).color;
      }
    };

    const initDots = () => {
      const width = canvas.width;
      const height = canvas.height;
      dots = [];
      for (let x = 0; x <= width; x += gap) {
        for (let y = 0; y <= height; y += gap) {
          dots.push({
            x,
            y,
            phase: Math.random() * Math.PI * 2,
            speed: 0.02 + Math.random() * 0.04,
          });
        }
      }
    };

    const resize = () => {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
      initDots();
      updateThemeColor();
    };

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      dots.forEach((dot) => {
        dot.phase += dot.speed;

        // Ambient blink opacity (0.1 to 0.4)
        let opacity = 0.25 + Math.sin(dot.phase) * 0.15;

        // Mouse spotlight effect (up to 0.8)
        if (isMouseInside) {
          const dx = dot.x - mouseRef.current.x;
          const dy = dot.y - mouseRef.current.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const radius = 180;

          if (distance < radius) {
            const spotlightIntensity = Math.pow(1 - distance / radius, 2);
            opacity = Math.max(opacity, spotlightIntensity * 0.8);
          }
        }

        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 1.0, 0, Math.PI * 2);
        ctx.globalAlpha = opacity;
        ctx.fillStyle = dotColor;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    resize();
    render();

    const resizeObserver = new ResizeObserver(resize);
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [isMouseInside]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const { left, top } = containerRef.current.getBoundingClientRect();
    const x = e.clientX - left;
    const y = e.clientY - top;

    mouseRef.current = { x, y };
    mouseX.set(x);
    mouseY.set(y);
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative w-full group overflow-hidden bg-background", className)}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsMouseInside(true)}
      onMouseLeave={() => {
        setIsMouseInside(false);
        mouseRef.current = { x: -1000, y: -1000 };
      }}
    >
      {/* Hidden element to capture theme color variable */}
      <div ref={colorRef} style={{ color: "var(--theme-primary)" }} className="hidden" />

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0" />

      {/* Interactive Cursor Glow */}
      {showCursorGlow && (
        <motion.div
          className={cn(
            "pointer-events-none absolute w-[400px] h-[400px] rounded-full blur-[80px] transition-opacity duration-500 z-0",
            isMouseInside ? "opacity-20" : "opacity-0"
          )}
          style={{
            left: mouseXSpring,
            top: mouseYSpring,
            translateX: "-50%",
            translateY: "-50%",
            background: "radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)"
          }}
        />
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
};

export default DotBackground;
