import { Activity, Cpu, Workflow } from "lucide-react"
import Image from "next/image"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

const accordionItems = [
  {
    id: "sha-pinning",
    icon: Cpu,
    title: "Unpinned third-party actions",
    description:
      "Detect mutable tags like v3, main, or master, explain the supply-chain risk, and pin resolvable third-party actions to full commit SHAs in reviewable pull requests.",
  },
  {
    id: "permissions",
    icon: Activity,
    title: "Overbroad GITHUB_TOKEN permissions",
    description:
      "Flag workflows that use write-all, broad write scopes, or missing explicit permissions so teams can move toward least-privilege defaults.",
  },
  {
    id: "risky-triggers",
    icon: Workflow,
    title: "Risky pull_request_target and privileged patterns",
    description:
      "Surface dangerous combinations like pull_request_target with untrusted checkout, secrets exposure, privileged jobs, and unsafe shell interpolation.",
  },
]

const Feature = () => {
  return (
    <section id="services" className="scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4">
        <div className="border-x border-border">
          <div className="px-8 py-4 sm:py-10 lg:px-12 lg:py-16">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                What action pin checks
              </p>
              <h2 className="mt-4 text-3xl font-medium sm:text-4xl lg:text-5xl">
                High-signal GitHub Actions security checks your team will
                actually review.
              </h2>
              <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
                We focus on workflow risks that are easy to miss in YAML review
                and expensive to ignore in production.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 border-t border-border lg:grid-cols-2">
            <div className="border-r border-border p-5 sm:p-6">
              <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-xl border border-border bg-muted/20">
                <Image
                  src="/images/platform/feature-security-checks.webp"
                  alt="GitHub Actions security review"
                  width={2400}
                  height={1800}
                  className="h-full w-full object-cover object-left-top"
                  unoptimized
                />
              </div>
            </div>
            <div>
              <Accordion defaultValue={["sha-pinning"]} multiple={false}>
                {accordionItems.map((item) => (
                  <AccordionItem
                    key={item.id}
                    value={item.id}
                    className="data-open:border-t-2 data-open:border-foreground data-open:border-b data-open:border-b-border"
                  >
                    <AccordionTrigger className="w-full cursor-pointer flex-col items-start rounded-none border-0 p-6 hover:no-underline **:data-[slot='accordion-trigger-icon']:hidden xl:p-12">
                      <div className="group-aria-expanded/accordion-trigger:hidden flex w-full items-center gap-3">
                        <item.icon size={24} className="shrink-0 text-foreground" />
                        <span className="text-xl font-medium text-foreground xl:text-2xl">
                          {item.title}
                        </span>
                      </div>
                      <div className="group-aria-expanded/accordion-trigger:flex hidden w-full flex-col items-start gap-10 xl:gap-16">
                        <item.icon size={24} className="text-muted-foreground" />
                        <span className="text-xl font-semibold text-foreground xl:text-2xl">
                          {item.title}
                        </span>
                      </div>

                      <AccordionContent className="pb-0 pt-3 text-lg font-normal text-muted-foreground xl:pt-5">
                        {item.description}
                      </AccordionContent>
                    </AccordionTrigger>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Feature
