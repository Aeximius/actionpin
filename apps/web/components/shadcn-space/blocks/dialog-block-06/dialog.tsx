import Link from "next/link"

import type { LegalDocument, LegalLink } from "@/app/legal/legal-documents"
import { navigationData } from "@/components/data/data"
import Footer from "@/components/layout/footer"
import Navbar from "@/components/layout/navbar"
import Spacer from "@/components/shared/spacer"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Separator } from "@workspace/ui/components/separator"
import { ArrowRight, CalendarDays, Mail } from "lucide-react"

type LegalDocumentPageProps = {
  document: LegalDocument
  links: LegalLink[]
}

export function LegalDocumentPage({
  document,
  links,
}: LegalDocumentPageProps) {
  const Icon = document.icon

  return (
    <>
      <Navbar navigationData={navigationData} />
      <main className="relative isolate min-h-svh overflow-hidden bg-background text-foreground">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0 opacity-35 dark:opacity-60"
            style={{
              backgroundImage:
                "radial-gradient(circle, var(--theme-primary) 1px, transparent 1.6px)",
              backgroundPosition: "top center",
              backgroundSize: "40px 40px",
            }}
          />
          <div
            className="absolute top-24 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, var(--theme-primary) 0%, transparent 72%)",
            }}
          />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-background via-background/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/75 to-transparent" />
        </div>

        <section className="relative z-10 mx-auto max-w-[84rem] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 xl:px-16">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:gap-10">
            <div className="overflow-hidden rounded-[28px] border border-border/70 bg-card/90 shadow-sm backdrop-blur-sm">
              <div className="border-b border-border/70 px-6 py-6 sm:px-8">
                <Badge
                  variant="outline"
                  className="rounded-full px-3 py-1 text-[11px] tracking-[0.18em] uppercase"
                >
                  Legal
                </Badge>
                <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Icon className="size-6" />
                    </div>
                    <div className="space-y-3">
                      <h1 className="text-3xl font-semibold sm:text-4xl">
                        {document.title}
                      </h1>
                      <p className="max-w-3xl text-base leading-7 text-muted-foreground">
                        {document.description}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border/70 bg-background/80 px-4 py-3 text-sm">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <CalendarDays className="size-4 text-primary" />
                      Last updated
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {document.lastUpdated}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {document.highlights.map((highlight) => (
                    <div
                      key={highlight}
                      className="rounded-2xl border border-border/70 bg-background/70 px-4 py-3 text-sm leading-6 text-muted-foreground"
                    >
                      {highlight}
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 py-6 sm:px-8">
                {document.sections.map((section, index) => (
                  <article
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-28 py-1"
                  >
                    <h2 className="text-xl font-semibold text-foreground">
                      {section.title}
                    </h2>
                    <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
                      {section.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                      {section.items ? (
                        <ul className="space-y-3 pl-5">
                          {section.items.map((item) => (
                            <li key={item} className="list-disc">
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    {index < document.sections.length - 1 ? (
                      <Separator className="mt-8" />
                    ) : null}
                  </article>
                ))}
              </div>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <Card className="border-border/70 bg-card/90 shadow-sm backdrop-blur-sm">
                <CardHeader className="border-b border-border/70">
                  <CardTitle>In this document</CardTitle>
                  <CardDescription>
                    Jump directly to the section you need.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <ScrollArea className="max-h-[20rem] pr-2">
                    <nav className="flex flex-col gap-2" aria-label="Legal sections">
                      {document.sections.map((section) => (
                        <a
                          key={section.id}
                          href={`#${section.id}`}
                          className="rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          {section.title}
                        </a>
                      ))}
                    </nav>
                  </ScrollArea>
                </CardContent>
              </Card>

              <Card className="border-border/70 bg-card/90 shadow-sm backdrop-blur-sm">
                <CardHeader className="border-b border-border/70">
                  <CardTitle>Related pages</CardTitle>
                  <CardDescription>
                    Public links you can use in product, footer, and search tools.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="flex flex-col gap-2">
                    {links.map((link) => {
                      const isCurrent = link.href === document.path

                      return isCurrent ? (
                        <div
                          key={link.href}
                          className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/60 px-3 py-2 text-sm font-medium text-foreground"
                        >
                          <span>{link.title}</span>
                          <span className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
                            current
                          </span>
                        </div>
                      ) : (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <span>{link.title}</span>
                          <ArrowRight className="size-4" />
                        </Link>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 bg-card/90 shadow-sm backdrop-blur-sm">
                <CardHeader className="border-b border-border/70">
                  <CardTitle>Questions?</CardTitle>
                  <CardDescription>
                    Contact support for privacy or terms requests.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <a
                    href="mailto:support@actionpin.dev"
                    className="inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
                  >
                    <Mail className="size-4" />
                    support@actionpin.dev
                  </a>
                </CardContent>
              </Card>
            </aside>
          </div>
        </section>
      </main>
      <Spacer />
      <Footer />
    </>
  )
}
