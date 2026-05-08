import Image from "next/image"
import Link from "next/link"

import { cn } from "@workspace/ui/lib/utils"

type AppBrandProps = {
  className?: string
  href?: string
  imageClassName?: string
  priority?: boolean
  showText?: boolean
  textClassName?: string
}

function AppBrandContent({
  imageClassName,
  priority = false,
  showText = true,
  textClassName,
}: Omit<AppBrandProps, "className" | "href">) {
  return (
    <>
      <Image
        src="/logos/actionpin_logo.svg"
        alt="ActionPin"
        width={40}
        height={40}
        priority={priority}
        className={cn("h-10 w-auto shrink-0", imageClassName)}
      />
      {showText ? (
        <span className={cn("text-sm font-semibold", textClassName)}>
          ActionPin
        </span>
      ) : null}
    </>
  )
}

export function AppBrand({
  className,
  href = "/",
  imageClassName,
  priority,
  showText = true,
  textClassName,
}: AppBrandProps) {
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)}>
      <AppBrandContent
        imageClassName={imageClassName}
        priority={priority}
        showText={showText}
        textClassName={textClassName}
      />
    </Link>
  )
}
