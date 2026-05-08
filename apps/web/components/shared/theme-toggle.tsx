"use client";

import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MoonIcon, SunIcon } from "lucide-react";

export const ThemeToggle = ({
  className,
  ...props
}: React.ComponentProps<typeof Button>) => {
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const isBlockPreviewPage =
    pathname?.startsWith("/blocks") && pathname?.endsWith("/preview");

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  if (isBlockPreviewPage) return <></>;

  // To avoid flickering
  if (!mounted) {
    return (
      <Button onClick={toggleTheme} variant="ghost" size="icon" {...props} />
    );
  }

  return (
    <Button
      onClick={toggleTheme}
      variant="ghost"
      {...props}
      className="cursor-pointer w-auto! h-auto! p-3 py-2.5 text-lg"
    >
      {resolvedTheme === "light" ? (
        <MoonIcon className="size-5" />
      ) : (
        <SunIcon className="size-5" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
};
