import Image from "next/image"
import Link from "next/link"

import { cn } from "@workspace/ui/lib/utils"

type AppBrandProps = {
  className?: string
  collapsedImageClassName?: string
  collapsedImageSrc?: string
  href?: string
  imageAlt?: string
  imageClassName?: string
  darkImageSrc?: string
  imageSrc?: string
  priority?: boolean
  showText?: boolean
  textClassName?: string
}

function AppBrandContent({
  collapsedImageClassName,
  collapsedImageSrc,
  darkImageSrc = "/logos/actionpin_logo.svg",
  imageAlt = "ActionPin",
  imageClassName,
  imageSrc = "/logos/actionpin_logo_light.svg",
  priority = false,
  showText = true,
  textClassName,
}: Omit<AppBrandProps, "className" | "href">) {
  return (
    <>
      <Image
        src={imageSrc}
        alt={imageAlt}
        width={40}
        height={40}
        priority={priority}
        className={cn(
          "h-10 w-auto shrink-0 dark:hidden",
          collapsedImageSrc && "group-data-[collapsible=icon]:hidden",
          imageClassName
        )}
      />
      <Image
        src={darkImageSrc}
        alt={imageAlt}
        width={40}
        height={40}
        priority={priority}
        className={cn(
          "hidden h-10 w-auto shrink-0 dark:block",
          collapsedImageSrc && "group-data-[collapsible=icon]:hidden",
          imageClassName
        )}
      />
      {collapsedImageSrc ? (
        <Image
          src={collapsedImageSrc}
          alt={imageAlt}
          width={40}
          height={40}
          priority={priority}
          className={cn(
            "hidden h-10 w-auto shrink-0 group-data-[collapsible=icon]:block",
            collapsedImageClassName
          )}
        />
      ) : null}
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
  collapsedImageClassName,
  collapsedImageSrc,
  darkImageSrc,
  href = "/",
  imageAlt,
  imageClassName,
  imageSrc,
  priority,
  showText = true,
  textClassName,
}: AppBrandProps) {
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)}>
      <AppBrandContent
        collapsedImageClassName={collapsedImageClassName}
        collapsedImageSrc={collapsedImageSrc}
        darkImageSrc={darkImageSrc}
        imageAlt={imageAlt}
        imageClassName={imageClassName}
        imageSrc={imageSrc}
        priority={priority}
        showText={showText}
        textClassName={textClassName}
      />
    </Link>
  )
}
