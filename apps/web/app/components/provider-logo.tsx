import Image from "next/image"

import { cn } from "@workspace/ui/lib/utils"

type ProviderLogoProps = {
  provider: "github" | "google"
  className?: string
}

const providerLogoMap = {
  github: {
    className: "dark:invert",
    src: "/logos/github-icon.svg",
  },
  google: {
    className: "",
    src: "/logos/google-icon.svg",
  },
} as const

export function ProviderLogo({ provider, className }: ProviderLogoProps) {
  const logo = providerLogoMap[provider]

  return (
    <Image
      alt=""
      aria-hidden="true"
      src={logo.src}
      width={16}
      height={16}
      unoptimized
      className={cn("size-4 shrink-0", logo.className, className)}
    />
  )
}
