import { Activity, Cpu, Workflow } from "lucide-react";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import Image from "next/image";

const accordionItems = [
  {
    id: "smarter-ai",
    icon: Cpu,
    title: "Smarter AI Solutions",
    description: "Smarter AI solutions don't just automate tasks. They connect data, workflows, and insights into a unified system growth.",
  },
  {
    id: "real-time-data",
    icon: Activity,
    title: "Real-Time Data Insights",
    description: "Smarter AI solutions don't just automate tasks. They connect data, workflows, and insights into a unified system growth.",
  },
  {
    id: "seamless-automation",
    icon: Workflow,
    title: "Seamless Automation",
    description: "Smarter AI solutions don't just automate tasks. They connect data, workflows, and insights into a unified system growth.",
  },
];

const Feature = () => {

  return (
    <section id="services" className="scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4">
        <div className="border-x border-border">
          <div className="py-4 sm:py-10 lg:py-20 px-8 lg:px-12">
            <div className=" flex flex-col gap-4 sm:gap-6 max-w-2xl">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-medium">
                We provide{" "}
                <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">best Features</span>
              </h2>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl">
                Design decisions don't happen in isolation. Lovart unifies color, layout, and voice into a cohesive brand world, built to scale.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-border">
            <div className="p-5 sm:p-6 border-r border-border">
              <div className="relative bg-[url('/images/feature-15-bg.webp')] bg-cover h-full w-full rounded-xl flex items-end justify-end">
                <Image
                  src="/images/feature-15-img.webp"
                  alt="feature-15"
                  width={500}
                  height={500}
                  className=" max-h-full w-auto object-contain pt-6 pl-6 sm:pt-12 sm:pl-12"
                />
              </div>
            </div>
            <div>
              <Accordion defaultValue={["smarter-ai"]} multiple={false}>
                {accordionItems.map((item) => (
                  <AccordionItem
                    key={item.id}
                    value={item.id}
                    className={"data-open:border-t-2 data-open:border-foreground data-open:border-b data-open:border-b-border"}
                  >
                    <AccordionTrigger className="p-6 xl:p-12 hover:no-underline rounded-none border-0 items-start **:data-[slot='accordion-trigger-icon']:hidden w-full flex flex-col cursor-pointer">
                      {/* Collapsed: inline icon + title */}
                      <div className="flex items-center gap-3 w-full group-aria-expanded/accordion-trigger:hidden">
                        <item.icon size={24} className="text-foreground shrink-0" />
                        <span className="text-xl xl:text-2xl font-medium text-foreground">{item.title}</span>
                      </div>
                      {/* Expanded: card layout with icon boxes + bold title */}
                      <div className="hidden group-aria-expanded/accordion-trigger:flex flex-col items-start w-full gap-10 xl:gap-20">
                        <div>
                          <item.icon size={24} className="text-muted-foreground" />
                        </div>
                        <span className="text-xl xl:text-2xl font-semibold text-foreground">{item.title}</span>
                      </div>

                      <AccordionContent className="text-lg font-normal text-muted-foreground pb-0 pt-3 xl:pt-5">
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
