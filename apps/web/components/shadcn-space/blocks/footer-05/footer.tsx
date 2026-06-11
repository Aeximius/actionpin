import Link from "next/link"

type FooterLegalLink = {
  href: string
  title: string
}

type FooterLegalLinksProps = {
  items: FooterLegalLink[]
}

export function FooterLegalLinks({ items }: FooterLegalLinksProps) {
  return (
    <nav
      aria-label="Legal"
      className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:gap-x-8"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {item.title}
        </Link>
      ))}
    </nav>
  )
}
