import Image from "next/image"
import Link from "next/link"

import { cn } from "@workspace/ui/lib/utils"

type AppBrandProps = {
  className?: string
  href?: string
  imageClassName?: string
  priority?: boolean
  textClassName?: string
}

function AppBrandContent({
  imageClassName,
  priority = false,
  textClassName,
}: Omit<AppBrandProps, "className" | "href">) {
  return (
    <>
      <Image
        src="/logos/actionpin_logo.png"
        alt="ActionPin"
        width={40}
        height={40}
        priority={priority}
        className={cn("size-10 shrink-0", imageClassName)}
      />
      <span className={cn("text-sm font-semibold", textClassName)}>
        ActionPin
      </span>
    </>
  )
}

export function AppBrand({
  className,
  href = "/",
  imageClassName,
  priority,
  textClassName,
}: AppBrandProps) {
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)}>
      <AppBrandContent
        imageClassName={imageClassName}
        priority={priority}
        textClassName={textClassName}
      />
    </Link>
  )
}
